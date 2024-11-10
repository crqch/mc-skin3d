"use client";

import { motion } from "framer-motion";
import { SiGithub } from "@icons-pack/react-simple-icons";
import { ChevronDown, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import SkinViewer3D, { CharacterOptions } from "../components/SkinViewer3D";
import Button from "../components/Button";
import Link from "next/link";

const managers = [
    "npm i",
    "pnpm i",
    "bun i",
    "yarn add"
]

const skins = [
    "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"
]

export default function Page() {
    const [pickedman, setpickedman] = useState(0)
    const [hovering, sethovering] = useState(true);
    const [characterOptions, setCharacterOptions] = useState<any & {
        mode: CharacterOptions["mode"]
    }>({
        isExpanded: false,
        slim: true,
        mode: "normal",
        enablePan: false,
        enableZoom: false,
        enableRotate: true,
        transitionDuration: 500,
        autoSpin: true,
        outerLayerDepth: 1,
        spinSpeed: 0.1,
        orbitDampingFactor: 0.05,
        cameraPos: [0, 0, 50],
        base64: skins[0]
    });

    return (
        <div className="flex flex-col justify-center items-center w-full min-h-screen">
            <motion.div layout className="flex flex-col rounded-lg bg-zinc-900/50 border border-zinc-500/50 p-4">
                <div>
                    <div onMouseEnter={() => sethovering(true)} onMouseLeave={() => sethovering(false)} className="font-mono overflow-hidden min-w-64 group select-none transition-transform flex flex-row gap-1">
                        <motion.div initial={{
                            marginLeft: managers[pickedman].length * -10 - 46
                        }} animate={{
                            marginLeft: hovering ? 0 : managers[pickedman].length * -10 - 20
                        }} transition={{
                            type: "spring", duration: 0.7
                        }} onClick={() => setpickedman(pickedman === managers.length - 1 ? 0 : pickedman + 1)} className={`flex flex-row overflow-hidden h-5 gap-1 group/pick cursor-pointer`}>
                            <motion.div className={`flex flex-col gap-3 whitespace-nowrap`} animate={{
                                y: (pickedman) * -36,
                                width: managers[pickedman].length * 9
                            }}>
                                {managers.map((m, i) => <p key={i} className={`text-white/50 group-hover/pick:text-white/80`}>{m}</p>)}
                            </motion.div>
                            <ChevronDown className={`w-5 h-5 text-white/50 group-hover/pick:text-white/80 ${pickedman === managers.length - 1 ? "group-active/pick:mt-[0px] mt-[2px] rotate-180" : "group-active/pick:mt-[2px]"} transition-all`} />
                        </motion.div>
                        <div className="flex flex-row gap-1 cursor-pointer" onClick={() => {
                            window.navigator.clipboard.writeText(managers[pickedman] + " mc-skin3d")
                            toast.success("Copied to clipboard!")
                        }}>
                            <p>mc-skin3d</p>
                            <Copy className="w-3 h-3 text-transparent transition-colors group-hover:text-white" />
                        </div>
                    </div>
                    <p className="inline-flex gap-1 items-center text-white/50 hover:text-white/80 cursor-pointer text-sm transition-colors"><SiGithub className="h-3 w-3" /> GitHub</p>
                    <div className="w-full border-t my-2 border-t-zinc-600"></div>
                    <h1>Minecraft 3D Skin Viewer</h1>
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="p-2 mt-2 bg-zinc-800 border border-zinc-500/50 rounded-md">
                            <SkinViewer3D characterOptions={{
                                slim: characterOptions.slim,
                                mode: characterOptions.mode,
                                outerLayerDepth: characterOptions.outerLayerDepth,
                                width: 400,
                                height: 600,
                                cameraPos: characterOptions.cameraPos,
                                characterExpanded: characterOptions.isExpanded,
                                transitionDuration: characterOptions.transitionDuration,
                                allowPan: characterOptions.enablePan,
                                allowZoom: characterOptions.enableZoom,
                                allowRotate: characterOptions.enableRotate,
                                autoSpin: characterOptions.autoSpin,
                                orbitDampingFactor: characterOptions.orbitDampingFactor,
                                spinSpeed: characterOptions.spinSpeed,
                            }} base64={characterOptions.base64} />
                        </div>
                        <div className="gap-2 flex flex-col">
                            <h2 className="w-full">Options</h2>
                            <div className="flex flex-wrap max-w-[40vh] gap-2">
                                <Button onClick={() => setCharacterOptions({
                                    ...characterOptions,
                                    slim: !characterOptions.slim
                                })}>Skin type: {characterOptions.slim ? "Slim" : "Classic"}</Button>
                                <Button onClick={() => setCharacterOptions({
                                    ...characterOptions,
                                    mode: characterOptions.mode === "normal" ? "wireframe" : "normal"
                                })}>Mode: {characterOptions.mode}</Button>
                                <Button onClick={() => setCharacterOptions({
                                    ...characterOptions,
                                    isExpanded: !characterOptions.isExpanded
                                })}>{characterOptions.isExpanded ? "Expanded" : "Not expanded"}</Button>
                                <Button onClick={() => setCharacterOptions({
                                    ...characterOptions,
                                    enablePan: !characterOptions.enablePan
                                })}>{characterOptions.enablePan ? "Disable" : "Enable"} panning</Button>
                                <Button onClick={() => setCharacterOptions({
                                    ...characterOptions,
                                    enableRotate: !characterOptions.enableRotate
                                })}>{characterOptions.enableRotate ? "Disable" : "Enable"} rotating</Button>
                                <Button onClick={() => setCharacterOptions({
                                    ...characterOptions,
                                    enableZoom: !characterOptions.enableZoom
                                })}>{characterOptions.enableZoom ? "Disable" : "Enable"} zooming</Button>
                                <Button onClick={() => setCharacterOptions({
                                    ...characterOptions,
                                    autoSpin: !characterOptions.autoSpin
                                })}>{characterOptions.autoSpin ? "Disable" : "Enable"} spin</Button>
                            </div>
                            <div className="flex flex-col">
                                <p className="text-sm">Outer layer depth</p>
                                <input className="px-4 py-1 h-min border-t border-zinc-500/50 rounded-md bg-zinc-600/50 focus-visible:outline-none focus:bg-zinc-600 hover:bg-zinc-600/70 active:bg-zinc-700 select-none transition-colors max-w-max" defaultValue={characterOptions.outerLayerDepth} onChange={(e) => {
                                    if (e.target.value === "") return;
                                    if (isNaN(parseInt(e.target.value))) return;
                                    setCharacterOptions({
                                        ...characterOptions,
                                        outerLayerDepth: parseFloat(e.target.value) ?? 1
                                    })
                                }} aria-controls="" />
                            </div>
                            <div className="flex flex-col">
                                <p className="text-sm">Orbit damping factor</p>
                                <input className="px-4 py-1 h-min border-t border-zinc-500/50 rounded-md bg-zinc-600/50 focus-visible:outline-none focus:bg-zinc-600 hover:bg-zinc-600/70 active:bg-zinc-700 select-none transition-colors max-w-max" defaultValue={characterOptions.orbitDampingFactor} onChange={(e) => {
                                    if (e.target.value === "") return;
                                    if (isNaN(parseInt(e.target.value))) return;
                                    setCharacterOptions({
                                        ...characterOptions,
                                        orbitDampingFactor: parseFloat(e.target.value) ?? 1
                                    })
                                }} aria-controls="" />
                            </div>
                            <div className="flex flex-col">
                                <p className="text-sm">Spin speed</p>
                                <input className="px-4 py-1 h-min border-t border-zinc-500/50 rounded-md bg-zinc-600/50 focus-visible:outline-none focus:bg-zinc-600 hover:bg-zinc-600/70 active:bg-zinc-700 select-none transition-colors max-w-max" value={characterOptions.spinSpeed} onChange={(e) => setCharacterOptions({
                                    ...characterOptions,
                                    spinSpeed: e.target.value
                                })} type="number" aria-controls="" />
                            </div>
                            <div className="flex flex-col">
                                <p className="text-sm">Transition duration</p>
                                <input className="px-4 py-1 h-min border-t border-zinc-500/50 rounded-md bg-zinc-600/50 focus-visible:outline-none focus:bg-zinc-600 hover:bg-zinc-600/70 active:bg-zinc-700 select-none transition-colors max-w-max" value={characterOptions.transitionDuration} onChange={(e) => setCharacterOptions({
                                    ...characterOptions,
                                    transitionDuration: e.target.value
                                })} type="number" aria-controls="" />
                            </div>
                            <div className="flex flex-col">
                                <p className="text-sm">Camera position</p>
                                <div className="flex flex-row gap-1">
                                    {[0, 1, 2].map((i) => <input key={i} className="px-2 h-min py-1 border-t border-zinc-500/50 rounded-md bg-zinc-600/50 focus-visible:outline-none focus:bg-zinc-600 hover:bg-zinc-600/70 active:bg-zinc-700 select-none transition-colors w-16" value={characterOptions.cameraPos[i]} onChange={(e) => setCharacterOptions((prev) => {
                                        return {
                                            ...prev,
                                            cameraPos: prev.cameraPos.map((k, l) => l === i ? e.target.value : k)
                                        };
                                    })} type="number" aria-controls="" />)}
                                </div>
                            </div>
                            <div className="flex flex-col">
                                <p>Skins</p>
                                <div className="flex flex-wrap gap-2 max-w-[40vh]">
                                    {skins.map((s, i) => <Button key={i} onClick={() => setCharacterOptions({
                                        ...characterOptions,
                                        base64: s
                                    })}>Skin {i}</Button>)}
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            </motion.div >
            <p className="font-mono text-zinc-400 mt-2"><Link className="text-zinc-300 underline underline-offset-2" href={"https://crqch.vercel.app/"}>crqch</Link> 2024</p>
        </div >
    )
}
