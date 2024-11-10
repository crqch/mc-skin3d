import { AnimatePresence, MotionConfig } from "framer-motion";
import { ReactNode, useRef } from "react";
import { motion } from "framer-motion"

export default function Button({
    className,
    children,
    onClick
}: {
    className?: StyleSheet;
    children: string | ReactNode | ReactNode[];
    onClick?: () => void;
}) {

    const id = useRef(Math.random()).current;

    return <motion.div transition={{
        type: 'spring',
        duration: 0.9
    }} key={children} layout layoutId={id} onClick={onClick} className="cursor-pointer h-min px-4 py-1 border-t border-zinc-500/50 rounded-md bg-zinc-600/50 hover:bg-zinc-600/70 active:bg-zinc-700 select-none transition-colors max-w-max">
        <AnimatePresence key={children} mode="sync">
            <motion.div initial={{ y: 10, opacity: 0 }} exit={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                {children}
            </motion.div>
        </AnimatePresence>
    </motion.div>
}