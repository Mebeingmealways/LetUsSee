import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NATION_META, NATIONS, type Nation, applyNation } from "@/features/theme/nations";
import { useIdentity } from "./useIdentity";

type Step = "nation" | "name" | "age" | "done";

export function OnboardingFlow({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>("nation");
  const [nation, setNation] = useState<Nation>("water");
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | "">("");
  const { complete } = useIdentity();

  function pickNation(n: Nation) {
    setNation(n);
    applyNation(n); // live preview
    setStep("name");
  }

  async function finish() {
    if (!name.trim() || typeof age !== "number" || age < 1) return;
    await complete({ name, age, nation });
    setStep("done");
    setTimeout(onDone, 400);
  }

  return (
    <div className={`relative min-h-dvh ${NATION_META[nation].particles}`}>
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 py-10">
        <AnimatePresence mode="wait">
          {step === "nation" && (
            <motion.div
              key="nation"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="w-full"
            >
              <h1 className="title mb-2 text-4xl font-bold tracking-wide">
                Choose your nation
              </h1>
              <p className="subtle mb-8">
                Your element shapes how Let Us See feels. Change it any time.
              </p>
              <div className="grid grid-cols-2 gap-4">
                {NATIONS.map((n) => {
                  const meta = NATION_META[n];
                  const selected = nation === n;
                  return (
                    <button
                      key={n}
                      onClick={() => pickNation(n)}
                      onMouseEnter={() => applyNation(n)}
                      className={`glass-strong relative aspect-square rounded-3xl p-5 text-left transition ${
                        selected ? "ring-2 ring-white/60" : ""
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${meta.primary}40, ${meta.deep}55)`,
                      }}
                    >
                      <div className="text-4xl">{meta.symbol}</div>
                      <div className="title mt-3 text-xl">{meta.name}</div>
                      <div className="subtle mt-1 text-sm leading-snug">
                        {meta.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === "name" && (
            <motion.div
              key="name"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="w-full"
            >
              <h1 className="title mb-2 text-4xl font-bold">What's your name?</h1>
              <p className="subtle mb-8">
                Only you and people you match with will see it.
              </p>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && name.trim() && setStep("age")}
                placeholder="e.g. Aarav"
                maxLength={40}
                className="glass w-full rounded-2xl px-5 py-4 text-lg outline-none placeholder:text-white/40"
              />
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setStep("nation")}
                  className="btn btn-ghost flex-1"
                >
                  Back
                </button>
                <button
                  onClick={() => name.trim() && setStep("age")}
                  className="btn btn-primary flex-1 disabled:opacity-40"
                  disabled={!name.trim()}
                >
                  Continue
                </button>
              </div>
            </motion.div>
          )}

          {step === "age" && (
            <motion.div
              key="age"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="w-full"
            >
              <h1 className="title mb-2 text-4xl font-bold">How old are you?</h1>
              <p className="subtle mb-8">
                We only use this to keep matches age-appropriate.
              </p>
              <input
                autoFocus
                type="number"
                inputMode="numeric"
                min={1}
                max={120}
                value={age}
                onChange={(e) =>
                  setAge(e.target.value === "" ? "" : Number(e.target.value))
                }
                onKeyDown={(e) => e.key === "Enter" && finish()}
                placeholder="21"
                className="glass w-full rounded-2xl px-5 py-4 text-lg outline-none placeholder:text-white/40"
              />
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setStep("name")}
                  className="btn btn-ghost flex-1"
                >
                  Back
                </button>
                <button
                  onClick={finish}
                  className="btn btn-primary flex-1 disabled:opacity-40"
                  disabled={typeof age !== "number" || age < 1}
                >
                  Enter Let Us See
                </button>
              </div>
            </motion.div>
          )}

          {step === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="title text-3xl">Welcome, {name}.</div>
              <div className="subtle mt-2">Preparing the cinema…</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
