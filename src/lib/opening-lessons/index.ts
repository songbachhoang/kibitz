// One lesson per opening, written by hand and checked with Stockfish (npm run lessons).
import { lesson as italian } from "./italian";
import { lesson as ruyLopez } from "./ruy-lopez";
import { lesson as scotch } from "./scotch";
import { lesson as fourKnights } from "./four-knights";
import { lesson as petrov } from "./petrov";
import { lesson as vienna } from "./vienna";
import { lesson as kingsGambit } from "./kings-gambit";
import { lesson as philidor } from "./philidor";
import { lesson as sicilian } from "./sicilian";
import { lesson as french } from "./french";
import { lesson as caroKann } from "./caro-kann";
import { lesson as scandinavian } from "./scandinavian";
import { lesson as pirc } from "./pirc";
import { lesson as alekhine } from "./alekhine";
import { lesson as qgd } from "./qgd";
import { lesson as qga } from "./qga";
import { lesson as slav } from "./slav";
import { lesson as semiSlav } from "./semi-slav";
import { lesson as london } from "./london";
import { lesson as kingsIndian } from "./kings-indian";
import { lesson as nimzoIndian } from "./nimzo-indian";
import { lesson as queensIndian } from "./queens-indian";
import { lesson as grunfeld } from "./grunfeld";
import { lesson as benoni } from "./benoni";
import { lesson as dutch } from "./dutch";
import { lesson as catalan } from "./catalan";
import { lesson as english } from "./english";
import type { OpeningLesson } from "./types";

export type { FamousGame, LessonBranch, LessonMove, OpeningLesson } from "./types";

export const LESSONS: OpeningLesson[] = [
  italian,
  ruyLopez,
  scotch,
  fourKnights,
  petrov,
  vienna,
  kingsGambit,
  philidor,
  sicilian,
  french,
  caroKann,
  scandinavian,
  pirc,
  alekhine,
  qgd,
  qga,
  slav,
  semiSlav,
  london,
  kingsIndian,
  nimzoIndian,
  queensIndian,
  grunfeld,
  benoni,
  dutch,
  catalan,
  english,
];

export const getOpeningLesson = (id: string) => LESSONS.find((l) => l.id === id);
