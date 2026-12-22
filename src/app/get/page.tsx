import QRCode from "qrcode";
import { InfoPage } from "@/components/InfoPage";
import { baseUrl } from "@/lib/urls";
import { GetTheApp } from "./GetTheApp";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Get the app",
  description: "Save We Party to your phone's home screen. Free, and no app store needed.",
};

/** Short link for flyers and bios: shows how to save We Party on whatever phone opens it. */
export default async function GetPage() {
  const url = `${await baseUrl()}/get`;
  const qr = await QRCode.toDataURL(url, { width: 480, margin: 2 });
  return (
    <InfoPage title="Get the app" intro={<p>Save We Party to your home screen and open it with one tap. It&apos;s free, with no app store.</p>}>
      <GetTheApp url={url} qr={qr} />
    </InfoPage>
  );
}
