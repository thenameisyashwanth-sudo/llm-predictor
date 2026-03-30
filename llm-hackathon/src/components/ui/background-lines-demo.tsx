import { BackgroundLines } from '@/components/ui/background-lines'

export default function BackgroundLinesDemo() {
  return (
    <BackgroundLines className="flex w-full flex-col items-center justify-center px-4">
      <h2 className="relative z-20 bg-gradient-to-b from-neutral-900 to-neutral-700 bg-clip-text py-2 text-center text-2xl font-bold font-sans tracking-tight text-transparent dark:from-neutral-600 dark:to-white md:py-10 md:text-4xl lg:text-7xl">
        Adaptive Explainable LLM
        <br />
        <span className="text-lg font-medium text-sky-400 md:text-2xl">Mistral · Groq judge</span>
      </h2>
      <p className="mx-auto max-w-xl text-center text-sm text-neutral-700 dark:text-neutral-400 md:text-lg">
        Compare two models with an independent judge, structured scores, and failure analysis — built for
        transparent evaluation.
      </p>
    </BackgroundLines>
  )
}
