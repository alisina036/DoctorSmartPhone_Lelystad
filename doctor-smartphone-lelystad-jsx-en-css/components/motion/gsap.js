// Eén plek waar GSAP en zijn plugins worden aangemeld.
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger)

export { gsap, ScrollTrigger }
