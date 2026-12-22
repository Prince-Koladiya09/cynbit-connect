import Shell from '@/components/Shell';import Detail from '@/components/Detail';import {session} from '@/server/security';import {redirect} from 'next/navigation';
export const metadata={title:'Enquiry details',robots:{index:false,follow:false}};export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{id:string}>}){if(!await session())redirect('/admin/login');const {id}=await params;return <Shell admin><Detail id={id}/></Shell>}
