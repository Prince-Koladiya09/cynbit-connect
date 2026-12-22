import {createHmac, createHash, randomBytes, timingSafeEqual} from 'node:crypto';
import {SignJWT,jwtVerify} from 'jose';
import {cookies} from 'next/headers';
import {db} from './db';
function secret(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('Configure SESSION_SECRET');return new TextEncoder().encode(s)}
export function hash(s:string){return createHash('sha256').update(s).digest('hex')}
export function equal(a:string,b:string){return a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))}
export function ref(){const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ23456789';return 'CYB-'+Array.from(randomBytes(12),b=>alphabet[b%alphabet.length]).join('')}
export function trackingToken(requestId:string){return createHmac('sha256',process.env.SESSION_SECRET??'').update('tracking:'+requestId).digest('base64url')}
export async function limit(req:Request,action:string,max:number){const ip=process.env.TRUST_PROXY==='true'?(req.headers.get('x-forwarded-for')?.split(',')[0].trim()??'unknown'):'local';const key=action+':'+createHmac('sha256',process.env.IP_HASH_SECRET??process.env.SESSION_SECRET??'').update(ip).digest('hex');const expiry=new Date(Date.now()+900000);const rows=await db.$queryRaw<{count:number}[]>`INSERT INTO "RateLimit" ("key","count","resetAt") VALUES (${key},1,${expiry}) ON CONFLICT ("key") DO UPDATE SET "count"=CASE WHEN "RateLimit"."resetAt"<NOW() THEN 1 ELSE "RateLimit"."count"+1 END,"resetAt"=CASE WHEN "RateLimit"."resetAt"<NOW() THEN ${expiry} ELSE "RateLimit"."resetAt" END RETURNING "count"`;return rows[0].count<=max}
export function originOK(r:Request){const origin=r.headers.get('origin');if(!origin)return true;try{const host=process.env.APP_URL?new URL(process.env.APP_URL).host:r.headers.get('host');return new URL(origin).host===host}catch{return false}}
export async function signIn(){const id=randomBytes(32).toString('hex');const expiresAt=new Date(Date.now()+8*3600000);await db.adminSession.create({data:{id,expiresAt}});const jwt=await new SignJWT({sid:id}).setProtectedHeader({alg:'HS256'}).setExpirationTime('8h').sign(secret());(await cookies()).set('connect_session',jwt,{httpOnly:true,secure:process.env.COOKIE_SECURE==='true'||process.env.APP_URL?.startsWith('https://')===true,sameSite:'strict',path:'/',expires:expiresAt});}
export async function session(){try{const token=(await cookies()).get('connect_session')?.value;if(!token)return null;const {payload}=await jwtVerify(token,secret(),{algorithms:['HS256']});const row=await db.adminSession.findUnique({where:{id:String(payload.sid)}});return row&&row.expiresAt>new Date()?row:null}catch{return null}}
export async function logout(){const s=await session();if(s)await db.adminSession.deleteMany({where:{id:s.id}});(await cookies()).delete('connect_session')}
