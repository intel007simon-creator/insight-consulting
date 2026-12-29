// 얼굴 인식·지문(패스키) 로그인. 서버에서만 씁니다.
// 얼굴 정보는 기기 밖으로 나오지 않습니다. 여기에는 기기가 만든 공개키만 저장합니다.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from '@simplewebauthn/server'
import { ADMIN_UID } from './adminUid'
import { getAdminDb } from './firebaseAdmin'
import { SITE } from './site'

// 쓰기는 firestore.rules의 마지막 규칙이 막고 있어 서버만 할 수 있습니다.
const COLLECTION = 'admin_passkeys'
const DEV = process.env.NODE_ENV !== 'production'
const HOST = new URL(SITE.domain).host
const RP_ID = DEV ? 'localhost' : HOST
const ORIGINS = DEV ? ['http://localhost:3000'] : [SITE.domain, `https://www.${HOST}`]
const CHALLENGE_MS = 5 * 60 * 1000

function passkeys() {
  const db = getAdminDb()
  if (!db) throw new Error('서버에 FIREBASE_SERVICE_ACCOUNT_KEY가 설정되지 않았습니다.')
  return db.collection(COLLECTION)
}

const docId = (credentialId) => createHash('sha256').update(credentialId).digest('hex')

// 서버가 5분 안에 낸 문제인지 저장하지 않고도 알 수 있게, 문제 안에 만료 시각과 서명을 넣습니다.
// 등록용 문제와 로그인용 문제는 서로 바꿔 쓸 수 없습니다.
function sign(purpose, body) {
  const key = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  if (!key) throw new Error('서버에 FIREBASE_SERVICE_ACCOUNT_KEY가 설정되지 않았습니다.')
  return createHmac('sha256', key).update(`passkey:${purpose}:`).update(body).digest()
}

function makeChallenge(purpose) {
  const body = Buffer.alloc(24)
  randomBytes(16).copy(body)
  body.writeBigUInt64BE(BigInt(Date.now() + CHALLENGE_MS), 16)
  return new Uint8Array(Buffer.concat([body, sign(purpose, body)]))
}

const checkChallenge = (purpose) => (challenge) => {
  const raw = Buffer.from(challenge, 'base64url')
  if (raw.length !== 56) return false
  const body = raw.subarray(0, 24)
  return timingSafeEqual(raw.subarray(24), sign(purpose, body)) && Number(body.readBigUInt64BE(16)) > Date.now()
}

export async function listPasskeys() {
  const snap = await passkeys().get()
  return snap.docs
    .map((d) => ({ id: d.id, label: d.data().label, created_at: d.data().created_at }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function deletePasskey(id) {
  await passkeys().doc(id).delete()
}

export async function registrationOptions() {
  const snap = await passkeys().get()
  return generateRegistrationOptions({
    rpName: SITE.company,
    rpID: RP_ID,
    userID: new TextEncoder().encode(ADMIN_UID),
    userName: '홈페이지 관리자',
    challenge: makeChallenge('register'),
    excludeCredentials: snap.docs.map((d) => ({ id: d.data().credential_id, transports: d.data().transports })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  })
}

export async function saveRegistration(response, label) {
  const { verified, registrationInfo } = await verifyRegistrationResponse({
    response,
    expectedChallenge: checkChallenge('register'),
    expectedOrigin: ORIGINS,
    expectedRPID: RP_ID,
  })
  if (!verified) return false
  const { credential } = registrationInfo
  await passkeys().doc(docId(credential.id)).set({
    credential_id: credential.id,
    public_key: Buffer.from(credential.publicKey).toString('base64url'),
    counter: credential.counter,
    transports: credential.transports || [],
    label,
    created_at: new Date().toISOString(),
  })
  return true
}

export function loginOptions() {
  return generateAuthenticationOptions({
    rpID: RP_ID, challenge: makeChallenge('login'), userVerification: 'required',
  })
}

// 'ok', 등록된 적 없는 패스키면 'unknown', 확인에 실패하면 'invalid'
export async function checkLogin(response) {
  if (typeof response?.id !== 'string') return 'invalid'
  const ref = passkeys().doc(docId(response.id))
  const saved = (await ref.get()).data()
  if (!saved) return 'unknown'
  let result
  try {
    result = await verifyAuthenticationResponse({
      response,
      expectedChallenge: checkChallenge('login'),
      expectedOrigin: ORIGINS,
      expectedRPID: RP_ID,
      credential: {
        id: saved.credential_id,
        publicKey: new Uint8Array(Buffer.from(saved.public_key, 'base64url')),
        counter: saved.counter,
        transports: saved.transports,
      },
    })
  } catch (e) {
    console.error('[passkey]', e)
    return 'invalid'
  }
  if (!result.verified) return 'invalid'
  const { newCounter } = result.authenticationInfo
  if (newCounter !== saved.counter) await ref.update({ counter: newCounter })
  return 'ok'
}
