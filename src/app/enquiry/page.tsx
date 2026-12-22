import Shell from '@/components/Shell';
import Wizard from '@/components/Wizard';
export const metadata={title:'Submit an enquiry'};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){const p=await searchParams;return <Shell><Wizard initial={p}/></Shell>}
