import makeQR from "qrcode-generator";

export const member="https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=b5532775e58d42a1a615feb93e9490c9";
export function supportQR(source:"7777"|"860"){
  const qr=makeQR(0,"M");
  qr.addData("https://www.undertangoclub.com/contribuir?desde="+source);
  qr.make();
  return qr;
}
