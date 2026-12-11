import QRCode from "qrcode";
import { PrintQrButton } from "./print-qr-button";

/** The member's check-in card. The QR code holds only the member code, nothing personal. */
export async function MemberQr({ code, name }: { code: string; name?: string }) {
  const svg = await QRCode.toString(code, { type: "svg", margin: 1, color: { dark: "#0b0b0b", light: "#ffffff" } });
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="w-36 bg-white p-2" aria-label={`QR code for ${code}`} role="img" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="flex flex-col items-start gap-2">
        <p className="text-lg font-semibold text-chalk">{code}</p>
        <p className="max-w-56 text-sm text-smoke">Scan at the front desk to check in.</p>
        <PrintQrButton svg={svg} code={code} name={name ?? ""} />
      </div>
    </div>
  );
}
