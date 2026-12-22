import Shell from '@/components/Shell';import Dashboard from '@/components/Dashboard';import {session} from '@/server/security';import {redirect} from 'next/navigation';
export const metadata={title:'Admin dashboard',robots:{index:false,follow:false}};export const dynamic='force-dynamic';
export default async function Page(){if(!await session())redirect('/admin/login');return <Shell admin><Dashboard/></Shell>}
