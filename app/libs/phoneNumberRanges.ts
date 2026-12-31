// Numbers that regulators set aside for fiction and testing. Kept in one file so
// they are easy to update. Re-check each list against its source before a release.

export const RANGES = {
  // North America: 555-0100 to 555-0199 in every area code
  // https://nanpa.com/numbering/555-line-numbers
  nanp: {
    usAreaCodes: [
      "201", "202", "206", "212", "213", "214", "303", "305", "312", "313", "404", "408",
      "415", "469", "480", "503", "512", "602", "617", "619", "646", "702", "713", "718",
    ],
    canadaAreaCodes: [
      "204", "250", "306", "403", "416", "418", "437", "438", "506", "514", "604", "613",
      "647", "780", "902", "905",
    ],
  },
  // Ofcom: 07700 900000-900999 (mobile) and 1,000 numbers per geographic block
  // https://www.ofcom.org.uk/phones-and-broadband/phone-numbers/numbers-for-drama
  uk: {
    mobilePrefix: "07700 900",
    // [area code, the part before the last three digits]
    landlineBlocks: [
      ["020", "7946 0"], ["0113", "496 0"], ["0114", "496 0"], ["0115", "496 0"],
      ["0116", "496 0"], ["0117", "496 0"], ["0118", "496 0"], ["0121", "496 0"],
      ["0131", "496 0"], ["0141", "496 0"], ["0151", "496 0"], ["0161", "496 0"],
      ["0191", "498 0"],
    ],
  },
  // ACMA: individual mobile numbers, and 5550 and 7010 landline blocks
  // https://www.acma.gov.au/phone-numbers-use-tv-shows-films-and-creative-works
  australia: {
    mobiles: [
      "570006", "570156", "570157", "570158", "570159", "570110", "570313", "570737",
      "571266", "571491", "571804", "572549", "572665", "572983", "573770", "573087",
      "574118", "574632", "575254", "575789", "576398", "576801", "577426", "577644",
      "578957", "578148", "578888", "579212", "579760", "579455",
    ], // each follows 0491
    areaCodes: ["2", "3", "7", "8"],
    landlineBlocks: ["5550", "7010"],
  },
  // Bundesnetzagentur "Drama Numbers"
  // https://www.bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Nummerierung/DramaNumbers/artikel.html
  germany: {
    // [area code, block that takes three more digits]
    landlineBlocks: [
      ["030", "23125"], ["069", "90009"], ["040", "66969"], ["0221", "4710"], ["089", "99998"],
    ],
    mobiles: [
      ["0152", "28817386"], ["0152", "28895456"], ["0152", "54599371"], ["0172", "9925904"],
      ["0172", "9968532"], ["0172", "9973185"], ["0172", "9973186"], ["0172", "9980752"],
      ["0174", "9091317"], ["0174", "9464308"],
    ],
    // [prefix, block that takes two more digits]
    mobileBlocks: [["0171", "39200"], ["0176", "040690"]],
  },
  // ARCEP numbering plan, section 2.5.12: each root takes four more digits
  // https://www.arcep.fr
  france: {
    landlineRoots: ["019900", "026191", "035301", "046571", "053649"],
    // 0639 is numbered under Mayotte, so its country code is +262
    mobileRoot: "063998",
    mobileCountryCode: "262",
  },
};
