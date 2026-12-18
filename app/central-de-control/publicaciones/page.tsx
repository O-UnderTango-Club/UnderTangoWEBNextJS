import type { Metadata } from "next";
import Social from "./Social";

export const metadata: Metadata = {
  title:"84 · Central de publicaciones | UnderTango",
  robots:{index:false,follow:false},
};
export default function Page(){return <Social />;}
