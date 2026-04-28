'use client'

import Image from "next/image"
import Link from "next/link"
import { ArrowRightIcon, PlayIcon, StarIcon } from '@heroicons/react/24/solid'
import { Star } from "lucide-react"

export default function Hero() {
  return (
    <div className="relative isolate overflow-hidden bg-gray-900 min-h-screen">
      {/* Background Pattern */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 -z-10 size-full stroke-white/10 [mask-image:radial-gradient(100%_100%_at_top_right,white,transparent)]"
      >
        <defs>
          <pattern
            x="50%"
            y={-1}
            id="hero-pattern"
            width={200}
            height={200}
            patternUnits="userSpaceOnUse"
          >
            <path d="M.5 200V.5H200" fill="none" />
          </pattern>
        </defs>
        <svg x="50%" y={-1} className="overflow-visible fill-gray-800/20">
          <path
            d="M-200 0h201v201h-201Z M600 0h201v201h-201Z M-400 600h201v201h-201Z M200 800h201v201h-201Z"
            strokeWidth={0}
          />
        </svg>
        <rect fill="url(#hero-pattern)" width="100%" height="100%" strokeWidth={0} />
      </svg>

      {/* Gradient Blur */}
      <div
        aria-hidden="true"
        className="absolute top-10 left-[calc(50%-4rem)] -z-10 transform-gpu blur-3xl sm:left-[calc(50%-18rem)] lg:top-[calc(50%-30rem)] lg:left-48 xl:left-[calc(50%-24rem)]"
      >
        <div
          style={{
            clipPath:
              'polygon(73.6% 51.7%, 91.7% 11.8%, 100% 46.4%, 97.4% 82.2%, 92.5% 84.9%, 75.7% 64%, 55.3% 47.5%, 46.5% 49.4%, 45% 62.9%, 50.3% 87.2%, 21.3% 64.1%, 0.1% 100%, 5.4% 51.1%, 21.4% 63.9%, 58.9% 0.2%, 73.6% 51.7%)',
          }}
          className="aspect-[1108/632] w-[69.25rem] bg-gradient-to-r from-[#80caff] to-[#4f46e5] opacity-20"
        />
      </div>

      <div className="mx-auto max-w-7xl px-6 pt-10 pb-24 sm:pb-32 lg:flex lg:px-8 lg:py-40">
        <div className="mx-auto max-w-2xl shrink-0 lg:mx-0 lg:pt-8">
          {/* Badge */}
          <div className="mt-24 sm:mt-32 lg:mt-16">
            <div className="inline-flex items-center rounded-full bg-indigo-500/10 px-3 py-1 text-sm/6 font-semibold text-indigo-400 ring-1 ring-indigo-500/20 ring-inset">
              <span className="relative flex h-2 w-2 mr-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-400"></span>
              </span>
              Rootserver innerhalb von 5 Minuten
            </div>
          </div>

          {/* Main Heading */}
          <h1 className="mt-10 text-5xl font-bold tracking-tight text-pretty text-white sm:text-7xl">
            <span className="bg-gradient-to-r from-cyan-400 via-blue-500 via-40% to-indigo-400 bg-clip-text text-transparent">
              Deploy
            </span> fast,<br />
            Scale{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 via-40% to-blue-700 bg-clip-text text-transparent">
              smart.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-8 text-lg font-medium text-pretty text-gray-400 sm:text-xl/8">
            elizon ist Ihr Partner für IT-Lösungen.<br />
            Mittels unseres eigenen ESTLN-Technologiestack profitieren Sie von niedrigen Preisen und einer +1 Tbit/s DDoS Protection.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Link 
              href="/rootserver" 
              className="group inline-flex items-center gap-x-2 rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 transition-all duration-200"
            >
              Jetzt starten
              <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link 
              href="/cp" 
              className="group inline-flex items-center gap-x-2 rounded-md bg-white/10 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-all duration-200"
            >
              <PlayIcon className="h-4 w-4" />
              Kundenportal
            </Link>
          </div>
        </div>

        {/* Hero Image */}
        <div className="mx-auto mt-16 flex max-w-2xl sm:mt-24 lg:mt-0 lg:mr-0 lg:ml-10 lg:max-w-none lg:flex-none xl:ml-32">
          <div className="max-w-3xl flex-none sm:max-w-5xl lg:max-w-none">
            <div className="relative">
              <Image
                alt="Server image"
                src="/dell_frontal.jpg"
                width={2432}
                height={720}
                className="w-[69.25rem] rounded-xl bg-white/5 ring-1 shadow-2xl ring-white/10"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
