import type {Metadata} from "next";
import Seguimiento from "./Seguimiento";
export const metadata:Metadata={title:"Seguimiento creativo · Panel privado",robots:{index:false,follow:false}};
export default function Page(){return <Seguimiento/>;}
