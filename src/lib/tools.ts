// How a tool handles the user's data; drives the file-handling wording in src/lib/file-handling.ts.
//   server       — uploads files (or form data) to our backend
//   ai           — sends text to our backend and on to OpenAI
//   browser-file — works on a file the user picks, entirely in the browser
//   browser      — works on text/data the user enters, entirely in the browser
//   none         — calculators, generators, timers etc.: no file-handling claim
export type Processing = 'server' | 'ai' | 'browser-file' | 'browser' | 'none'
// `thirdParty: true` marks a tool whose input can reach an outside service from the browser: live
// prices, YouTube images, or the browser's speech services (Chrome sends speech-recognition audio to
// Google, and online voices send text). It can't claim to run entirely in the browser, so it gets
// no in-browser badge.

export type Tool = {
  iconType: string
  title: string
  desc: string
  href: string
  cat: string
  processing: Processing
  thirdParty?: true
}

export type Category = {
  id: string
  label: string
  iconType: string
}

export type ComingTool = {
  icon: string
  title: string
  desc: string
}

export const TOOLS: Tool[] = [
  // Text
  { iconType:'word-counter',    title:'Word Counter',            desc:'Count words, chars & reading time',       href:'/word-counter',              cat:'text', processing:'browser' },
  { iconType:'text-case',       title:'Text Case Converter',     desc:'UPPER, lower, Title, camelCase & more',   href:'/text-case-converter',       cat:'text', processing:'browser' },
  { iconType:'lorem',           title:'Lorem Ipsum Generator',   desc:'Placeholder text for designs',            href:'/lorem-ipsum',               cat:'text', processing:'browser' },
  { iconType:'markdown',        title:'Markdown Editor',         desc:'Write and preview Markdown live',         href:'/markdown-editor',           cat:'text', processing:'browser' },
  // Calculators
  { iconType:'tip',             title:'Tip Calculator',          desc:'Split bills and calculate tips',          href:'/tip-calculator',            cat:'calc', processing:'none' },
  { iconType:'zakat',           title:'Zakat Calculator',        desc:'Calculate Zakat on cash, gold & silver',  href:'/zakat-calculator',          cat:'calc', processing:'none', thirdParty:true },
  { iconType:'bmi',             title:'BMI Calculator',          desc:'Body mass index — metric & imperial',     href:'/bmi-calculator',            cat:'calc', processing:'none' },
  { iconType:'percentage',      title:'Percentage Calculator',   desc:'5 types of percentage calculations',      href:'/percentage-calculator',     cat:'calc', processing:'none' },
  { iconType:'age',             title:'Age Calculator',          desc:'Exact age + zodiac + next birthday',      href:'/age-calculator',            cat:'calc', processing:'none' },
  { iconType:'discount',        title:'Discount Calculator',     desc:'Find sale price and savings',   href:'/discount-calculator',       cat:'calc', processing:'none' },
  { iconType:'unit',            title:'Unit Converter',          desc:'Length, weight, temperature & more',      href:'/unit-converter',            cat:'calc', processing:'none' },
  // Security
  { iconType:'password',        title:'Password Generator',      desc:'Cryptographically secure passwords',      href:'/password-generator',        cat:'security', processing:'none' },
  // QR
  { iconType:'qr',              title:'QR Code Generator',       desc:'URL, WiFi, email QR codes — free',        href:'/qr-generator',              cat:'qr', processing:'browser' },
  // Colour
  { iconType:'hex-rgb',         title:'HEX ↔ RGB Converter',     desc:'Convert between colour code formats',     href:'/hex-rgb-converter',         cat:'color', processing:'browser' },
  { iconType:'css-gradient',    title:'CSS Gradient Generator',  desc:'Build beautiful CSS gradients visually',  href:'/css-gradient',              cat:'color', processing:'browser' },
  // Developer
  { iconType:'json',            title:'JSON Formatter',          desc:'Format, validate and minify JSON',        href:'/json-formatter',            cat:'dev', processing:'browser' },
  { iconType:'base64',          title:'Base64 Encoder/Decoder',  desc:'Encode text or decode Base64 strings',    href:'/base64-encoder',            cat:'dev', processing:'browser' },
  { iconType:'url-encoder',     title:'URL Encoder/Decoder',     desc:'Encode or decode URL strings',            href:'/url-encoder',               cat:'dev', processing:'browser' },
  // Fun
  { iconType:'random',          title:'Random Number Generator', desc:'Random numbers in any range',             href:'/random-number-generator',   cat:'fun', processing:'none' },
  { iconType:'coin-flip',       title:'Coin Flip & Dice Roller', desc:'Flip coins, roll any dice',               href:'/coin-flip',                 cat:'fun', processing:'none' },
  { iconType:'stopwatch',       title:'Stopwatch & Timer',       desc:'Online stopwatch + countdown timer',      href:'/stopwatch',                 cat:'fun', processing:'none' },
  // New tools
  { iconType:'number-words', title:'Number to Words',         desc:'Convert numbers to written English words', href:'/number-to-words', cat:'text', processing:'browser' },
  { iconType:'roman',        title:'Roman Numeral Converter', desc:'Convert numbers ↔ Roman numerals',         href:'/roman-numerals',  cat:'text', processing:'browser' },
  { iconType:'text-diff',    title:'Text Diff Checker',       desc:'Compare two texts and highlight changes',  href:'/text-diff',       cat:'text', processing:'browser' },
  { iconType:'csv-json',     title:'CSV to JSON Converter',   desc:'Convert CSV spreadsheet data to JSON',     href:'/csv-to-json',     cat:'dev', processing:'browser' },
  { iconType:'uuid',         title:'UUID Generator',          desc:'Generate random UUID v4 identifiers',      href:'/uuid-generator',  cat:'dev', processing:'browser' },
  // Calculators (new)
  { iconType:'timezone',   title:'Time Zone Converter',      desc:'Convert times between any time zones',        href:'/timezone-converter',   cat:'calc', processing:'none' },
  { iconType:'date-diff',  title:'Date Difference',          desc:'Days, weeks, months between two dates',       href:'/date-difference',      cat:'calc', processing:'none' },
  { iconType:'salary',     title:'Salary Calculator',        desc:'Convert hourly ↔ annual salary',    href:'/salary-calculator',    cat:'calc', processing:'none' },
  { iconType:'gpa',        title:'GPA Calculator',           desc:'Calculate GPA from course grades',            href:'/gpa-calculator',       cat:'calc', processing:'none' },
  { iconType:'calorie',    title:'Calorie Calculator',       desc:'BMR & TDEE from age, height & weight',        href:'/calorie-calculator',   cat:'calc', processing:'none' },
  { iconType:'pomodoro',   title:'Pomodoro Timer',           desc:'Focus timer with work & break intervals',     href:'/pomodoro-timer',       cat:'fun', processing:'none' },
  // Developer (new)
  { iconType:'jwt',        title:'JWT Decoder',              desc:'Decode & inspect JSON Web Tokens',            href:'/jwt-decoder',          cat:'dev', processing:'browser' },
  { iconType:'hash',       title:'Hash Generator',           desc:'MD5, SHA-1, SHA-256, SHA-512 hashes',         href:'/hash-generator',       cat:'dev', processing:'browser' },
  { iconType:'xml',        title:'XML Formatter',            desc:'Format, validate and minify XML code',        href:'/xml-formatter',        cat:'dev', processing:'browser' },
  { iconType:'yaml',       title:'YAML ↔ JSON Converter',   desc:'Convert between YAML and JSON formats',        href:'/yaml-to-json',         cat:'dev', processing:'browser' },
  { iconType:'json-csv',   title:'JSON to CSV Converter',   desc:'Convert JSON arrays to CSV spreadsheets',      href:'/json-to-csv',          cat:'dev', processing:'browser' },
  { iconType:'sql',        title:'SQL Formatter',            desc:'Format and beautify SQL queries',             href:'/sql-formatter',        cat:'dev', processing:'browser' },
  { iconType:'regex',      title:'Regex Tester',             desc:'Test and debug regular expressions live',     href:'/regex-tester',         cat:'dev', processing:'browser' },
  { iconType:'html-md',    title:'HTML to Markdown',         desc:'Convert HTML code to Markdown format',        href:'/html-to-markdown',     cat:'dev', processing:'browser' },
  { iconType:'md-html',    title:'Markdown to HTML',         desc:'Convert Markdown to HTML with preview',       href:'/markdown-to-html',     cat:'dev', processing:'browser' },
  { iconType:'slug',       title:'Slug Generator',           desc:'Convert text to URL-friendly slugs',          href:'/slug-generator',       cat:'dev', processing:'browser' },
  { iconType:'entities',   title:'HTML Entity Encoder',      desc:'Encode & decode HTML entities',               href:'/html-entities',        cat:'dev', processing:'browser' },
  { iconType:'cron',       title:'Cron Expression Generator',desc:'Build and explain cron job schedules',        href:'/cron-generator',       cat:'dev', processing:'browser' },
  // Batch 3 — Text
  { iconType:'char-count',    title:'Character Counter',       desc:'Count chars, words, sentences & more',       href:'/character-counter',    cat:'text', processing:'browser' },
  { iconType:'reverse-text',  title:'Reverse Text',            desc:'Reverse chars, words, or flip upside down',  href:'/reverse-text',         cat:'text', processing:'browser' },
  { iconType:'remove-dup',    title:'Remove Duplicates',       desc:'Remove duplicate lines from any text',        href:'/remove-duplicates',    cat:'text', processing:'browser' },
  { iconType:'sort-lines',    title:'Sort Lines',              desc:'Alphabetical, numeric or random sorting',     href:'/sort-lines',           cat:'text', processing:'browser' },
  { iconType:'find-replace',  title:'Find & Replace',          desc:'Multi-pattern text find and replace',         href:'/find-replace',         cat:'text', processing:'browser' },
  { iconType:'slug-adv',      title:'Text to Slug',            desc:'Batch URL slug generator',                   href:'/text-to-slug',         cat:'text', processing:'browser' },
  { iconType:'strip-html',    title:'Strip HTML Tags',         desc:'Extract plain text from HTML code',           href:'/strip-html',           cat:'text', processing:'browser' },
  { iconType:'quotes',        title:'Quote Generator',         desc:'Famous quotes by category',                  href:'/quote-generator',      cat:'text', processing:'browser' },
  // Batch 3 — Color
  { iconType:'palette',       title:'Color Palette',           desc:'5 palette modes from any base color',         href:'/color-palette',        cat:'color', processing:'browser' },
  { iconType:'color-blind',   title:'Color Blindness Sim',     desc:'Test colors for accessibility',               href:'/color-blindness',      cat:'color', processing:'browser' },
  // Batch 3 — Security
  { iconType:'pw-strength',   title:'Password Strength',       desc:'Test password security strength',             href:'/password-strength',    cat:'security', processing:'browser' },
  { iconType:'pin-gen',       title:'PIN Generator',           desc:'Generate secure PINs and codes',              href:'/pin-generator',        cat:'security', processing:'none' },
  { iconType:'username',      title:'Username Generator',      desc:'Creative random username ideas',               href:'/username-generator',   cat:'security', processing:'none' },
  // Batch 3 — Dev & Fun
  { iconType:'binary',        title:'Binary ↔ Decimal',        desc:'Convert binary, decimal, hex, octal',         href:'/binary-decimal',       cat:'dev', processing:'browser' },
  { iconType:'morse',         title:'Morse Code',              desc:'Translate text ↔ Morse with audio',           href:'/morse-code',           cat:'fun', processing:'none' },
  { iconType:'base-conv',     title:'Number Base Converter',   desc:'Convert between any number bases',            href:'/base-converter',       cat:'dev', processing:'browser' },
  { iconType:'timestamp',     title:'Timestamp Converter',     desc:'Unix timestamp ↔ human-readable dates',       href:'/timestamp-converter',  cat:'dev', processing:'browser' },
  { iconType:'text-binary',   title:'Text to Binary',          desc:'Convert text to binary code',                 href:'/text-to-binary',       cat:'dev', processing:'browser' },
  // Batch 4 — Fun
  { iconType:'magic-8',      title:'Magic 8 Ball',           desc:'Classic Magic 8-Ball predictions',          href:'/magic-8-ball',          cat:'fun', processing:'none' },
  { iconType:'decision',     title:'Decision Maker',          desc:'Yes/No or multi-choice random decider',     href:'/decision-maker',        cat:'fun', processing:'none' },
  { iconType:'team-picker',  title:'Team Picker',             desc:'Shuffle names into random teams',           href:'/team-picker',           cat:'fun', processing:'none' },
  { iconType:'rand-color',   title:'Random Color',            desc:'Random colors with palette mode',           href:'/random-color',          cat:'color', processing:'browser' },
  { iconType:'emoji',        title:'Random Emoji',            desc:'Pick random emojis by category',            href:'/emoji-picker',          cat:'fun', processing:'none' },
  { iconType:'yes-no',       title:'Yes No Picker',           desc:'Spinning coin yes/no flipper',              href:'/yes-no-picker',         cat:'fun', processing:'none' },
  { iconType:'img-base64',   title:'Image to Base64',         desc:'Convert images to Base64 in browser',       href:'/image-to-base64',       cat:'dev', processing:'browser-file' },
  { iconType:'bitrate',      title:'Bitrate Calculator',      desc:'Bitrate, duration, file size calc',         href:'/bitrate-calculator',    cat:'calc', processing:'none' },
  { iconType:'aspect',       title:'Aspect Ratio',            desc:'Resolution and ratio calculator',           href:'/aspect-ratio',          cat:'calc', processing:'none' },
  { iconType:'length',       title:'Length Converter',        desc:'mm, cm, m, km, ft, miles & more',           href:'/length-converter',      cat:'calc', processing:'none' },
  { iconType:'weight',       title:'Weight Converter',        desc:'g, kg, lbs, oz, stones & more',             href:'/weight-converter',      cat:'calc', processing:'none' },
  { iconType:'temp',         title:'Temperature Converter',   desc:'Celsius, Fahrenheit, Kelvin & more',        href:'/temperature-converter', cat:'calc', processing:'none' },
  { iconType:'volume',       title:'Volume Converter',        desc:'ml, l, cups, gallons, ounces',              href:'/volume-converter',      cat:'calc', processing:'none' },
  { iconType:'speed',        title:'Speed Converter',         desc:'mph, km/h, knots, mach & pace',             href:'/speed-converter',       cat:'calc', processing:'none' },
  { iconType:'lorem-adv',    title:'Lorem Ipsum Advanced',    desc:'Hipster, corporate & tech lorem types',     href:'/lorem-advanced',        cat:'text', processing:'browser' },
  { iconType:'uuid-bulk',    title:'UUID Bulk Generator',     desc:'Generate up to 1000 UUIDs at once',         href:'/uuid-bulk',             cat:'dev', processing:'browser' },
  { iconType:'md-cheat',     title:'Markdown Cheatsheet',     desc:'Live editor with interactive cheatsheet',   href:'/markdown-cheatsheet',   cat:'dev', processing:'browser' },
  { iconType:'beautifier',   title:'Code Beautifier',         desc:'Format HTML, CSS, JS, SQL, XML, JSON',      href:'/code-beautifier',       cat:'dev', processing:'browser' },
  { iconType:'words-num',    title:'Words to Number',         desc:'"five hundred" converts to 500',            href:'/words-to-number',       cat:'text', processing:'browser' },
  { iconType:'ascii',        title:'ASCII Art Generator',     desc:'Convert text to ASCII art fonts',           href:'/ascii-art',             cat:'fun', processing:'none' },
  // Batch 5
  { iconType:'anagram',      title:'Anagram Generator',       desc:'Generate letter rearrangements from any word',            href:'/anagram-generator',           cat:'text', processing:'browser' },
  { iconType:'palindrome',   title:'Palindrome Checker',      desc:'Check if text reads same forwards and backwards',         href:'/palindrome-checker',          cat:'text', processing:'browser' },
  { iconType:'word-freq',    title:'Word Frequency Counter',  desc:'Count word occurrences and visualize frequency',          href:'/word-frequency',              cat:'text', processing:'browser' },
  { iconType:'tts',          title:'Text to Speech',          desc:'Convert text to spoken audio via browser',                href:'/text-to-speech',              cat:'text', processing:'none', thirdParty:true },
  { iconType:'stt',          title:'Speech to Text',          desc:'Voice transcription via your browser',                    href:'/speech-to-text',              cat:'text', processing:'none', thirdParty:true },
  { iconType:'letter-space', title:'Letter Spacing Generator',desc:'Add spaces/separators between letters',                   href:'/letter-spacing',              cat:'text', processing:'browser' },
  { iconType:'sentence',     title:'Sentence Counter',        desc:'Sentence stats and readability scores',                   href:'/sentence-counter',            cat:'text', processing:'browser' },
  { iconType:'word-counter', title:'Detailed Word Counter',   desc:'Analyze text in detail',                                  href:'/detailed-word-counter',       cat:'text', processing:'browser' },
  { iconType:'tax',          title:'Tax Calculator',          desc:'Estimate income tax for US, UK, Canada, Australia',       href:'/tax-calculator',              cat:'calc', processing:'none' },
  { iconType:'invest',       title:'Investment Calculator',   desc:'Project stock/savings growth over time',                  href:'/investment-calculator',       cat:'calc', processing:'none' },
  { iconType:'retire',       title:'Retirement Calculator',   desc:'401k/IRA nest egg and withdrawal projections',            href:'/retirement-calculator',       cat:'calc', processing:'none' },
  { iconType:'body-fat',     title:'Body Fat Calculator',     desc:'Calculate body fat % with Navy or BMI method',            href:'/body-fat-calculator',         cat:'calc', processing:'none' },
  { iconType:'macro',        title:'Macro Calculator',        desc:'Daily protein, carbs, and fat targets by goal',           href:'/macro-calculator',            cat:'calc', processing:'none' },
  { iconType:'water',        title:'Water Intake Calculator', desc:'Daily hydration needs based on weight and activity',      href:'/water-intake',                cat:'calc', processing:'none' },
  { iconType:'fuel',         title:'Fuel Cost Calculator',    desc:'Estimate trip fuel cost and per-person share',            href:'/fuel-cost',                   cat:'calc', processing:'none' },
  { iconType:'calorie',      title:'Pregnancy Calculator',    desc:'Pregnancy due date calculator',                           href:'/pregnancy-due-date-calculator',cat:'calc', processing:'none' },
  { iconType:'flexbox',      title:'CSS Flexbox Generator',   desc:'Visual flexbox layout builder with live preview',         href:'/flexbox-generator',           cat:'dev', processing:'browser' },
  { iconType:'grid-gen',     title:'CSS Grid Generator',      desc:'Visual CSS Grid builder with live preview',               href:'/grid-generator',              cat:'dev', processing:'browser' },
  { iconType:'animation',    title:'CSS Animation Generator', desc:'Build CSS keyframe animations visually',                  href:'/animation-generator',         cat:'dev', processing:'browser' },
  { iconType:'favicon',      title:'Favicon Generator',       desc:'Generate favicons from text or initials',                 href:'/favicon-generator',           cat:'dev', processing:'browser' },
  { iconType:'contrast',     title:'Color Contrast Checker',  desc:'WCAG accessibility contrast ratio checker',               href:'/color-contrast',              cat:'color', processing:'browser' },

  // === PDF Tools ===
  { iconType:'pdf-unlock',   title:'Unlock PDF',           desc:'Remove password from PDF',                href:'/unlock-pdf',                  cat:'pdf', processing:'server' },
  { iconType:'pdf-protect',  title:'Protect PDF',          desc:'Password-protect PDF files',              href:'/protect-pdf',                 cat:'pdf', processing:'server' },
  { iconType:'pdf-info',     title:'PDF Info',             desc:'Page count and PDF metadata',             href:'/pdf-info',                    cat:'pdf', processing:'server' },
  { iconType:'pdf-text',     title:'Extract PDF Text',     desc:'Get text content from PDF',               href:'/pdf-to-text',                 cat:'pdf', processing:'server' },
  { iconType:'excel-pdf',    title:'Excel to PDF',         desc:'Convert spreadsheet to PDF',              href:'/excel-to-pdf',                cat:'pdf', processing:'server' },
  { iconType:'pdf-ppt',      title:'PDF to PowerPoint',    desc:'Convert PDF to slides',                   href:'/pdf-to-ppt',                  cat:'pdf', processing:'server' },
  { iconType:'ppt-pdf',      title:'PowerPoint to PDF',    desc:'Convert slides to PDF',                   href:'/ppt-to-pdf',                  cat:'pdf', processing:'server' },
  { iconType:'pdf-archive',  title:'PDF to PDF/A',         desc:'Convert to archival format',              href:'/pdf-to-pdfa',                 cat:'pdf', processing:'server' },
  { iconType:'html-pdf',     title:'HTML to PDF',          desc:'Convert HTML files to PDF',               href:'/html-to-pdf',                 cat:'pdf', processing:'server' },
  { iconType:'pdf-numbers',  title:'PDF Page Numbers',     desc:'Add page numbers to PDF',                 href:'/pdf-page-numbers',            cat:'pdf', processing:'server' },
  { iconType:'pdf-hf',       title:'PDF Header/Footer',    desc:'Add header and footer text',              href:'/pdf-header-footer',           cat:'pdf', processing:'server' },
  { iconType:'pdf-delete',   title:'Delete PDF Pages',     desc:'Remove specific pages from PDF',          href:'/pdf-delete-pages',            cat:'pdf', processing:'server' },
  { iconType:'pdf-reorder',  title:'Reorder PDF Pages',    desc:'Change page order in PDF',                href:'/pdf-reorder-pages',           cat:'pdf', processing:'server' },
  { iconType:'pdf-extract',  title:'Extract PDF Pages',    desc:'Pull pages into a new PDF',               href:'/pdf-extract-pages',           cat:'pdf', processing:'server' },
  { iconType:'pdf-merge-sp', title:'Merge Specific Pages', desc:'Combine specific pages from PDFs',        href:'/pdf-merge-specific',          cat:'pdf', processing:'server' },
  { iconType:'pdf-sign',     title:'Sign PDF',             desc:'Add e-signature to PDF',                  href:'/pdf-sign',                    cat:'pdf', processing:'server' },
  { iconType:'pdf-annotate', title:'Annotate PDF',         desc:'Add notes and highlights to PDF',         href:'/pdf-annotate',                cat:'pdf', processing:'server' },
  { iconType:'pdf-archive',  title:'Compress PDF',         desc:'Reduce PDF file size online',             href:'/compress-pdf',                cat:'pdf', processing:'server' },
  { iconType:'pdf-merge-sp', title:'Merge PDF',            desc:'Combine multiple PDFs into one',          href:'/merge-pdf',                   cat:'pdf', processing:'server' },
  { iconType:'pdf-extract',  title:'Split PDF',            desc:'Split into single pages, groups of N pages, or custom ranges',          href:'/split-pdf',                   cat:'pdf', processing:'server' },
  { iconType:'pdf-reorder',  title:'Rotate PDF',           desc:'Rotate PDF pages permanently',            href:'/rotate-pdf',                  cat:'pdf', processing:'server' },
  { iconType:'pdf-annotate', title:'PDF Editor',           desc:'Reorder, rotate & delete PDF pages',      href:'/pdf-editor',                  cat:'pdf', processing:'server' },
  { iconType:'pdf-text',     title:'PDF to JPG',           desc:'Convert PDF pages to JPG images',         href:'/pdf-to-jpg',                  cat:'pdf', processing:'server' },
  { iconType:'pdf-text',     title:'PDF to PNG',           desc:'Convert PDF pages to PNG images',         href:'/pdf-to-png',                  cat:'pdf', processing:'server' },
  { iconType:'pdf-text',     title:'PDF to Word',          desc:'Convert PDF to editable Word',            href:'/pdf-to-word',                 cat:'pdf', processing:'server' },
  { iconType:'html-pdf',     title:'PNG to PDF',           desc:'Convert PNG images to PDF',               href:'/png-to-pdf',                  cat:'pdf', processing:'server' },
  { iconType:'html-pdf',     title:'Word to PDF',          desc:'Convert Word documents to PDF',           href:'/word-to-pdf',                 cat:'pdf', processing:'server' },
  { iconType:'html-pdf',     title:'JPG to PDF',           desc:'Convert JPG, PNG and WebP images to PDF', href:'/jpg-to-pdf',                  cat:'pdf', processing:'server' },

  // === Image Tools ===
  { iconType:'img-compress', title:'Compress Image',       desc:'Reduce image file size',                  href:'/compress-image',              cat:'image', processing:'server' },
  { iconType:'img-resize',   title:'Resize Image',         desc:'Change image dimensions',                 href:'/resize-image',                cat:'image', processing:'server' },
  { iconType:'img-convert',  title:'Convert Image Format', desc:'JPG, PNG, WebP, AVIF formats',            href:'/image-convert',               cat:'image', processing:'server' },
  { iconType:'img-crop',     title:'Crop Image',           desc:'Crop to square or custom ratio',          href:'/image-crop',                  cat:'image', processing:'server' },
  { iconType:'img-rotate',   title:'Rotate Image',         desc:'Rotate 90/180/270 degrees',               href:'/rotate-image',                cat:'image', processing:'server' },
  { iconType:'img-flip',     title:'Flip Image',           desc:'Horizontal or vertical flip',             href:'/flip-image',                  cat:'image', processing:'server' },
  { iconType:'img-gray',     title:'Grayscale Image',      desc:'Convert to black and white',              href:'/grayscale-image',             cat:'image', processing:'server' },
  { iconType:'img-info',     title:'Image Info',           desc:'Get image dimensions and metadata',       href:'/image-info',                  cat:'image', processing:'server' },
  { iconType:'batch-compress',title:'Batch Compress',      desc:'Compress multiple images at once',        href:'/compress-images-batch',       cat:'image', processing:'server' },
  { iconType:'batch-resize', title:'Batch Resize',         desc:'Resize multiple images at once',          href:'/resize-images-batch',         cat:'image', processing:'server' },
  { iconType:'batch-convert',title:'Batch Convert',        desc:'Convert multiple images at once',         href:'/convert-images-batch',        cat:'image', processing:'server' },
  { iconType:'exif',         title:'EXIF Stripper',        desc:'Remove image metadata for privacy',       href:'/exif-stripper',               cat:'image', processing:'server' },
  { iconType:'img-watermark',title:'Watermark Image',      desc:'Add text watermark to images',            href:'/watermark-image',             cat:'image', processing:'server' },
  { iconType:'img-colors',   title:'Image Color Picker',   desc:'Extract dominant colors from image',      href:'/image-color-picker',          cat:'image', processing:'server' },
  { iconType:'img-blur',     title:'Blur Image',           desc:'Apply Gaussian blur effect',              href:'/blur-image',                  cat:'image', processing:'server' },
  { iconType:'heic',         title:'HEIC to JPG',          desc:'Convert iPhone HEIC photos to JPG',       href:'/heic-to-jpg',                 cat:'image', processing:'server' },
  { iconType:'webp',         title:'WebP to JPG',          desc:'Convert WebP to standard JPG',            href:'/webp-to-jpg',                 cat:'image', processing:'server' },
  { iconType:'svg-png',      title:'SVG to PNG',           desc:'Convert SVG vectors to PNG',              href:'/svg-to-png',                  cat:'image', processing:'server' },
  { iconType:'img-ico',      title:'Image to ICO',         desc:'Create favicon ICO file',                 href:'/image-to-ico',                cat:'image', processing:'server' },
  { iconType:'png-ico',      title:'PNG to ICO',           desc:'Multi-size ICO pack from PNG',            href:'/png-to-ico',                  cat:'image', processing:'server' },
  { iconType:'add-bg',       title:'Add Image Background', desc:'Add solid color background to image',     href:'/add-image-background',        cat:'image', processing:'server' },
  { iconType:'batch-convert',title:'Merge Images',         desc:'Combine multiple images into one',        href:'/merge-images',                cat:'image', processing:'server' },
  { iconType:'img-gray',     title:'Background Remover',   desc:'Remove image backgrounds, get transparent PNG', href:'/bg-remove',             cat:'image', processing:'browser-file' },

  // === OCR Tools ===
  { iconType:'ocr-img',      title:'Image to Text (OCR)',  desc:'Extract text from images',                href:'/image-to-text',               cat:'ocr', processing:'server' },
  { iconType:'ocr-pdf',      title:'PDF OCR',              desc:'Extract text from scanned PDFs',          href:'/pdf-ocr',                     cat:'ocr', processing:'server' },
  { iconType:'ocr-img',      title:'Video to Text',        desc:'Read on-screen text from video frames',   href:'/video-to-text',               cat:'ocr', processing:'server' },

  // === Specialty Tools ===
  { iconType:'passport',     title:'Passport Photo Maker', desc:'Create 2×2 inch passport photos',         href:'/passport-photo',              cat:'specialty', processing:'browser-file' },
  { iconType:'favicon-img',  title:'Favicon from Image',   desc:'Generate favicon sizes from image',       href:'/favicon-from-image',          cat:'specialty', processing:'server' },
  { iconType:'social-crops', title:'Social Media Crops',   desc:'Auto-crop for Instagram, FB, Twitter',    href:'/social-media-crops',          cat:'specialty', processing:'server' },
  { iconType:'instagram-sq', title:'Instagram Square',     desc:'Crop image to 1:1 ratio',                 href:'/instagram-square',            cat:'specialty', processing:'server' },
  { iconType:'qr-reader',    title:'QR Code Reader',       desc:'Decode QR codes from images',             href:'/qr-reader',                   cat:'specialty', processing:'server' },
  { iconType:'favicon',      title:'Logo Maker',           desc:'Create simple text logos',                 href:'/logo-maker',                  cat:'specialty', processing:'browser' },

  // === Document Tools ===
  { iconType:'invoice',      title:'Invoice Generator',    desc:'Create professional invoices',            href:'/invoice-generator',           cat:'docs', processing:'server' },
  { iconType:'receipt',      title:'Receipt Generator',    desc:'Generate receipts',             href:'/receipt-generator',           cat:'docs', processing:'server' },
  { iconType:'po',           title:'Purchase Order',       desc:'Create purchase orders',                  href:'/purchase-order-generator',    cat:'docs', processing:'server' },
  { iconType:'letterhead',   title:'Letterhead Generator', desc:'Design business letterheads',             href:'/letterhead-generator',        cat:'docs', processing:'server' },
  { iconType:'resume',       title:'Resume Builder',       desc:'Build professional resumes',              href:'/resume-builder',              cat:'docs', processing:'server' },
  { iconType:'biz-card',     title:'Business Card Maker',  desc:'Design business cards',                   href:'/business-card-generator',     cat:'docs', processing:'server' },

  // === Utility ===
  { iconType:'pdf-pages',    title:'PDF Page Counter',     desc:'Count pages in PDF files',                href:'/pdf-page-counter',            cat:'util', processing:'server' },
  { iconType:'meta-gen',     title:'Meta Description',     desc:'Generate SEO meta descriptions',          href:'/meta-description-generator',  cat:'dev', processing:'browser' },
  { iconType:'yt-thumb',     title:'YouTube Thumbnail',    desc:'Download YouTube thumbnails',             href:'/youtube-thumbnail',           cat:'util', processing:'none', thirdParty:true },

  // === AI Tools ===
  { iconType:'ai', title:'AI Summarizer',             desc:'Summarize long text',        href:'/ai-summarizer',       cat:'ai', processing:'ai' },
  { iconType:'ai', title:'AI Grammar Checker',        desc:'Fix grammar and spelling errors',      href:'/ai-grammar',          cat:'ai', processing:'ai' },
  { iconType:'ai', title:'AI Paraphraser',            desc:'Rewrite text in different styles',     href:'/ai-paraphraser',      cat:'ai', processing:'ai' },
  { iconType:'ai', title:'AI Resume Improver',        desc:'Enhance resume bullet points',         href:'/ai-resume-improver',  cat:'ai', processing:'ai' },
  { iconType:'ai', title:'AI Cover Letter Generator', desc:'Create professional cover letters',    href:'/ai-cover-letter',     cat:'ai', processing:'ai' },
  { iconType:'ai', title:'AI Email Writer',           desc:'Write professional emails',            href:'/ai-email-writer',     cat:'ai', processing:'ai' },
  { iconType:'ai', title:'AI Translator',             desc:'Translate to 30+ languages',           href:'/ai-translator',       cat:'ai', processing:'ai' },
  { iconType:'ai', title:'AI Tone Changer',           desc:'Adjust text tone (formal, casual)',    href:'/ai-tone-changer',     cat:'ai', processing:'ai' },
]

// Single source of truth for the tool count shown anywhere on the site (titles, meta, footer, ...).
export const TOOL_COUNT = TOOLS.length

/** Number of registered tools in the given categories (ids from CATS). */
export function toolCount(...cats: string[]): number {
  return TOOLS.filter(t => cats.includes(t.cat)).length
}
export const TOOL_COUNT_LABEL = String(TOOL_COUNT)

export const COMING: ComingTool[] = [
  { icon:'📄', title:'PDF to Word',         desc:'Convert PDF to editable Word' },
  { icon:'🖼', title:'Image Compressor',    desc:'Reduce image size' },
  { icon:'✂️', title:'Background Remover',  desc:'AI removes image backgrounds' },
  { icon:'🌐', title:'IP Address Lookup',   desc:'Find IP location info' },
  { icon:'📧', title:'Email Validator',     desc:'Validate email addresses' },
  { icon:'🔑', title:'MD5 Hash Generator',  desc:'Generate MD5 hashes' },
  { icon:'📋', title:'HTML Formatter',      desc:'Beautify HTML code' },
]

export const CATS: Category[] = [
  { id:'all',       label:'All Tools',    iconType:'all' },
  { id:'pdf',       label:'PDF',          iconType:'pdf' },
  { id:'image',     label:'Image',        iconType:'image' },
  { id:'text',      label:'Text',         iconType:'text' },
  { id:'calc',      label:'Calculators',  iconType:'calc' },
  { id:'dev',       label:'Developer',    iconType:'dev' },
  { id:'color',     label:'Colour',       iconType:'color' },
  { id:'docs',      label:'Documents',    iconType:'docs' },
  { id:'specialty', label:'Specialty',    iconType:'specialty' },
  { id:'ocr',       label:'OCR',          iconType:'ocr' },
  { id:'ai',        label:'AI Tools',     iconType:'ai' },
  { id:'util',      label:'Utility',      iconType:'util' },
  { id:'security',  label:'Security',     iconType:'security' },
  { id:'qr',        label:'QR Code',      iconType:'qr' },
  { id:'fun',       label:'Fun & Random', iconType:'fun' },
]

// The home page's "Popular tools" grid, shown while the search is empty and "All" is selected.
// Edit freely: each entry is a tool's href from TOOLS above, in display order; an unknown href is skipped.
export const POPULAR_TOOL_HREFS: string[] = [
  '/merge-pdf', '/compress-pdf', '/pdf-to-word',      // PDF
  '/compress-image', '/resize-image', '/bg-remove',   // Image
  '/ai-grammar',                                      // AI
  '/word-counter',                                    // Text
  '/json-formatter',                                  // Developer
  '/percentage-calculator',                           // Calculators
  '/qr-generator',                                    // QR Code
  '/password-generator',                              // Security
]

export function getPopularTools(): Tool[] {
  return POPULAR_TOOL_HREFS.flatMap(href => TOOLS.find(t => t.href === href) ?? [])
}

const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)

// Everyday words for what a tool does that its title and description don't use. A query word also
// matches when one of these alternatives starts a word of the tool ("shrink image" finds Compress Image).
const SEARCH_SYNONYMS: Record<string, string[]> = {
  shrink: ['compress', 'reduce', 'resize'],
  smaller: ['compress', 'reduce', 'resize'],
  reduce: ['compress'],
  combine: ['merge'],
  join: ['merge'],
}

/**
 * Tools where every word of `query` (or one of its SEARCH_SYNONYMS) starts a word of the tool's title,
 * description, category name or URL ("pdf word" finds PDF to Word but not "password"; "bg" finds
 * /bg-remove). Title matches come first, then registry order. The home page and the NavBar both use it.
 */
export function searchTools(query: string): Tool[] {
  const q = query.trim().toLowerCase()
  const words = wordsOf(q)
  if (!words.length) return []
  const joined = words.length > 1 ? words.join('') : '' // "Wi-Fi" also tries "wifi", "e mail" "email"
  const matches = (text: string) => {
    const textWords = wordsOf(text)
    return words.every(w => [w, ...(SEARCH_SYNONYMS[w] ?? [])].some(alt => textWords.some(tw => tw.startsWith(alt)))) ||
      (joined !== '' && textWords.some(tw => tw.startsWith(joined)))
  }
  const rank = (title: string) =>
    title.toLowerCase().startsWith(q) ? 0 : title.toLowerCase().includes(q) ? 1 : matches(title) ? 2 : 3
  return TOOLS
    .filter(t => matches(`${t.title} ${t.desc} ${getCategory(t.cat)?.label ?? ''} ${t.href}`))
    .map((tool, i) => ({ tool, i, r: rank(tool.title) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map(x => x.tool)
}

export function getToolsByCategory(catId: string): Tool[] {
  if (catId === 'all') return TOOLS
  return TOOLS.filter(t => t.cat === catId)
}

export function getCategory(catId: string): Category | undefined {
  return CATS.find(c => c.id === catId)
}
