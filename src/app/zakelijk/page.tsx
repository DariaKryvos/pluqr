import type { Metadata } from 'next';
import Link from 'next/link';
import CartProvider from '../../components/CartProvider';
import Navbar from '../../components/Navbar';
import DeliveryChecker from '../../components/DeliveryChecker';
import SocialLinks from '../../components/SocialLinks';
import BrandLogo from '../../components/BrandLogo';
import BusinessRequestForm from '../../components/BusinessRequestForm';
import { absoluteUrl,site } from '../../lib/seo/site';
const description='Glutenvrije en vegan oliebollen voor je bedrijf, borrel of evenement. Vraag vrijblijvend een zakelijke bestelling aan bij PLUQR.';
export const metadata:Metadata={title:'Zakelijk bestellen',description,alternates:{canonical:'/zakelijk'},openGraph:{type:'website',locale:'nl_NL',siteName:site.name,title:'Zakelijk bestellen',description,url:absoluteUrl('/zakelijk')}};
export default function BusinessPage(){return <CartProvider><div className="opening-header product-page-header"><DeliveryChecker/><Navbar dark/></div><main className="about-page"><section className="about-story business-page" aria-labelledby="business-title"><div><p className="scene-eyebrow">Zakelijk bestellen</p><h1 id="business-title">Oliebollen voor je team, klanten of evenement.</h1><p>Een borrel, een kantoortraktatie of een eindejaarsevent? Bij PLUQR geniet iedereen mee: onze oliebollen zijn glutenvrij en vegan.</p><p>Vertel ons wat je nodig hebt. We sturen je binnen één werkdag een voorstel met de mogelijkheden voor bezorging of afhalen in Amsterdam.</p><p>Liever direct contact? Mail naar <strong>info@pluqr.nl</strong>.</p></div><BusinessRequestForm/></section><footer className="site-footer"><SocialLinks/><div className="cinema-footer"><BrandLogo className="brand-logo-footer brand-logo-inverse"/><Link href="/#producten">Bestel oliebollen ↗</Link></div><p className="site-credit">Made by Megokruto Tech</p></footer></main></CartProvider>;}
