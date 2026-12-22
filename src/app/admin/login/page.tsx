import Shell from '@/components/Shell';import Login from '@/components/Login';import {session} from '@/server/security';import {redirect} from 'next/navigation';
export const metadata={title:'Admin login',robots:{index:false,follow:false}};export const dynamic='force-dynamic';
export default async function Page(){if(await session())redirect('/admin');return <Shell admin><Login/></Shell>}
