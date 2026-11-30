/* Research the motivation library leans on. Every entry was looked up (2026-11-30);
   see motivation/RESEARCH.md for what each one found and its limits. */
export type Source = { cite: string; url: string }

export const SOURCES = {
  gollwitzer2006: {
    cite: 'Gollwitzer & Sheeran (2006). Implementation intentions and goal achievement: a meta-analysis. Advances in Experimental Social Psychology 38, 69–119.',
    url: 'https://doi.org/10.1016/S0065-2601(06)38002-1',
  },
  lally2010: {
    cite: 'Lally, van Jaarsveld, Potts & Wardle (2010). How are habits formed: modelling habit formation in the real world. European Journal of Social Psychology 40(6).',
    url: 'https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit',
  },
  hatzigeorgiadis2011: {
    cite: 'Hatzigeorgiadis, Zourbanos, Galanis & Theodorakis (2011). Self-talk and sports performance: a meta-analysis. Perspectives on Psychological Science 6(4), 348–356.',
    url: 'https://doi.org/10.1177/1745691611413136',
  },
  blanchfield2014: {
    cite: 'Blanchfield, Hardy, de Morree, Staiano & Marcora (2014). Talking yourself out of exhaustion. Medicine & Science in Sports & Exercise 46(5), 998–1007.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24121242/',
  },
  dai2014: {
    cite: 'Dai, Milkman & Riis (2014). The fresh start effect: temporal landmarks motivate aspirational behavior. Management Science 60(10), 2563–2582.',
    url: 'https://doi.org/10.1287/mnsc.2014.1901',
  },
  breines2012: {
    cite: 'Breines & Chen (2012). Self-compassion increases self-improvement motivation. Personality and Social Psychology Bulletin 38(9), 1133–1143.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/22645164/',
  },
  mah2011: {
    cite: 'Mah, Mah, Kezirian & Dement (2011). The effects of sleep extension on the athletic performance of collegiate basketball players. Sleep 34(7), 943–950.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21731144/',
  },
  locke2002: {
    cite: 'Locke & Latham (2002). Building a practically useful theory of goal setting and task motivation: a 35-year odyssey. American Psychologist 57(9), 705–717.',
    url: 'https://goal-lab.psych.umn.edu/orgpsych/2020/readings/5.%20Motivation/Locke%20&%20Latham%20(2002).pdf',
  },
  galla2015: {
    cite: 'Galla & Duckworth (2015). More than resisting temptation: beneficial habits mediate the relationship between self-control and positive life outcomes. Journal of Personality and Social Psychology 109(3).',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4731333',
  },
  amabile2011: {
    cite: 'Amabile & Kramer (2011). The power of small wins. Harvard Business Review 89(5).',
    url: 'https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity',
  },
  jones2002: {
    cite: 'Jones, Hanton & Connaughton (2002). What is this thing called mental toughness? Journal of Applied Sport Psychology 14(3), 205–218.',
    url: 'https://pure.cardiffmet.ac.uk/en/publications/what-is-this-thing-called-mental-toughness-an-investigation-of-el/',
  },
  bandura: {
    cite: 'Bandura, self-efficacy theory; e.g. Ashford, Edmunds & French (2010), meta-analysis of interventions on self-efficacy and physical activity, British Journal of Health Psychology.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19586583/',
  },
} satisfies Record<string, Source>

export type SourceKey = keyof typeof SOURCES
