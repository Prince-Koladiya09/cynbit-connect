import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:{default:'Cynbit Technologies | Cynbit Connect',template:'%s | Cynbit Connect'},description:'Discover Cynbit services and BitElevate, submit an enquiry and follow its progress.',robots:{index:false,follow:false},icons:{icon:'/favicon.svg'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" className="__variable_64a611 __variable_855f89 light scroll-smooth"><head><link rel="stylesheet" href="/original/57ff0b2b25dad4bf.css"/><link rel="stylesheet" href="/original/2111bc7b10569bdd.css"/><link rel="stylesheet" href="/original/material.css"/></head><body className="antialiased bg-surface min-h-screen flex flex-col">{children}</body></html>}
