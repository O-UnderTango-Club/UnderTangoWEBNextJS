"use client";

import dynamic from "next/dynamic";
import "./sala.css";

const Partitura = dynamic(async()=>{
  const [score,map]=await Promise.all([import("./partitura"),import("./control-map")]);
  await map.loadLocalBackup();
  return score.default;
}, {ssr:false});

export default function Multiversos860Page() {
  return <Partitura />;
}
