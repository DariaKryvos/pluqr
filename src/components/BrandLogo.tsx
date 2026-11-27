interface Props { className?: string; dark?: boolean }
export default function BrandLogo({ className = '', dark = className.includes('brand-logo-footer')&&!className.includes('brand-logo-inverse') }: Props) {
  return <a className={`brand-logo ${className}`} href="/#experience" aria-label="PLUQR — home"><img src={dark?'/pluqr-logo-optimized.webp':'/pluqr-logo-white-optimized.webp'} alt="PLUQR" width={1600} height={537}/></a>;
}
