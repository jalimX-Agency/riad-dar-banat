import Image from "next/image";
import { mediaUrl } from "@/lib/media";

// TODO: address, contacts, legal links
export function Footer() {
  return (
    <footer data-theme="dark" className="py-16">
      <div className="wrap">
        <Image src={mediaUrl("brand/logo/svg/primary-gold.svg")} alt="Dar Banat" width={160} height={164} unoptimized />
      </div>
    </footer>
  );
}
