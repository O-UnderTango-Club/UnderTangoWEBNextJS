import {amountInput,decimalCents,isObject} from "./finance-model";
export const currencies=["ARS","BRL","USD","PYG"] as const;
export type Currency=typeof currencies[number];
export type Breakdown=Record<Currency,{amount:string;rate:string|null}>;
export const currencyNames:Record<Currency,string>={ARS:"Pesos argentinos",BRL:"Reales brasileños",USD:"Dólares estadounidenses",PYG:"Guaraníes paraguayos"};
export function parseBreakdown(input:unknown):Breakdown{
 if(!isObject(input)||Object.keys(input).length!==4)throw new Error("Ingresá los cuatro saldos.");
 const out={} as Breakdown;
 for(const c of currencies){
  const item=input[c];
  if(!isObject(item))throw new Error("Saldo inválido.");
  const amount=amountInput(item.amount);
  if(amount===null)throw new Error("Ingresá un importe (cero si no tenés saldo).");
  let rate:string|null=null;
  if(c==="ARS"){if(item.rate!=="1")throw new Error("Tipo de cambio ARS inválido.");rate="1";}
  else if(item.rate!==null&&item.rate!==""){
   if(typeof item.rate!=="string")throw new Error("Tipo de cambio inválido.");
   rate=item.rate.trim().replace(",",".");
   if(!/^(0|[1-9]\d{0,14})(\.\d{1,6})?$/.test(rate)||scaledRate(rate)<=BigInt(0))throw new Error("Ingresá un cambio positivo con hasta seis decimales.");
  }else if(decimalCents(amount)>BigInt(0))throw new Error("Ingresá el tipo de cambio para "+c+".");
  out[c]={amount,rate};
 }
 return out;
}
function scaledRate(rate:string):bigint{
 const [whole,fraction=""]=rate.split(".");
 return BigInt(whole)*BigInt(1000000)+BigInt(fraction.padEnd(6,"0"));
}
export function totalReserve(b:Breakdown):string{
 let scaled=BigInt(0);
 for(const c of currencies){const {amount,rate}=b[c];if(rate!==null)scaled+=decimalCents(amount)*scaledRate(rate);}
 const cents=(scaled+BigInt(500000))/BigInt(1000000);
 if(cents>=BigInt("100000000000000000"))throw new Error("El total excede el límite permitido.");
 return String(cents/BigInt(100))+"."+String(cents%BigInt(100)).padStart(2,"0");
}
