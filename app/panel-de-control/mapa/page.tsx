import type { Metadata } from "next";
import MapView from "./MapView";
export const metadata:Metadata = { title:"Mapa de obras y proyectos", robots:{index:false,follow:false} };
export default function Page(){return <MapView/>}
