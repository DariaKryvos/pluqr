import { Instagram, Facebook, Linkedin } from 'lucide-react';
function WhatsAppIcon(){return <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.66 15L2 22l5.15-1.35A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.08-1.12l-.29-.17-3.05.8.81-2.97-.19-.3A8 8 0 1 1 12 20Zm4.39-5.99c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.92-1.18-.71-.63-1.18-1.42-1.32-1.66-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.47-.39-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.51.1.46-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"/></svg>;}
function TikTokIcon(){return <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.7 1h-3.8v14.9a3.2 3.2 0 1 1-2.8-3.2V8.9a7 7 0 1 0 6.6 7V8.4a9.4 9.4 0 0 0 5.3 1.7V6.3A5.4 5.4 0 0 1 16.7 1Z"/></svg>;}
// Every PLUQR account, shared by the footer and the full-screen menu.
export const socialLinks=[
 {name:'Instagram',href:'https://www.instagram.com/pluqr/',icon:<Instagram size={24} strokeWidth={1.9} aria-hidden="true"/>},
 {name:'Facebook',href:'https://www.facebook.com/pluqr',icon:<Facebook size={24} strokeWidth={1.9} aria-hidden="true"/>},
 {name:'LinkedIn',href:'https://www.linkedin.com/company/102668311',icon:<Linkedin size={24} strokeWidth={1.9} aria-hidden="true"/>},
 {name:'WhatsApp',href:'https://wa.me/31853015920',icon:<WhatsAppIcon/>},
 {name:'TikTok',href:'https://www.tiktok.com/@pluqrofficial',icon:<TikTokIcon/>},
];
export default function SocialLinks(){
 return <nav className="footer-social" aria-label="PLUQR op sociale media"><p>Volg PLUQR</p><div>{socialLinks.map(({name,href,icon})=><a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`PLUQR op ${name} (opent in nieuw tabblad)`}><span className="social-icon-disc">{icon}</span><span className="social-platform-name">{name}</span></a>)}</div></nav>;
}
