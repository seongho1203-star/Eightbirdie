import type {Metadata,Viewport} from 'next';
import './globals.css';
import './compact.css';
import './jtfag.css';
import './schedule.css';
import './density.css';
export const metadata:Metadata={title:'에잇버디 · 우리 여덟의 골프리그',description:'어벤져스조와 어쩌냐조, 매 라운드 바뀌는 우리 여덟의 골프 이야기.',robots:{index:false,follow:false},manifest:'/api/manifest',icons:{icon:[{url:'/icons/eightbirdie-golf-v2-32.png',sizes:'32x32',type:'image/png'},{url:'/icons/eightbirdie-golf-v2-192.png',sizes:'192x192',type:'image/png'}],shortcut:'/icons/eightbirdie-golf-v2-192.png',apple:{url:'/icons/eightbirdie-golf-v2-180.png',sizes:'180x180',type:'image/png'}},appleWebApp:{capable:true,statusBarStyle:'default',title:'에잇버디'}};
export const viewport:Viewport={width:'device-width',initialScale:1,themeColor:'#124e3d'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ko"><body>{children}</body></html>}
