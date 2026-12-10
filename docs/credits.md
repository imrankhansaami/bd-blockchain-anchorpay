# Credits

## Motion assets

The website uses free Lottie animations from [LottieFiles](https://lottiefiles.com), used under the
[Lottie Simple License](https://lottiefiles.com/page/license). Attribution is encouraged by the
license and is recorded here.

| Local file | Animation | Source |
|---|---|---|
| `payment-success.lottie` | Add To Cart Success | [LottieFiles success collection](https://lottiefiles.com/free-animations/success) |
| `payment-processing.lottie` | Success / progress arc | [LottieFiles success collection](https://lottiefiles.com/free-animations/success) |
| `proof-verified.lottie` | Security shield check | [LottieFiles security collection](https://lottiefiles.com/free-animations/security) |
| `block-loading.lottie` | Block Loading | [LottieFiles blockchain collection](https://lottiefiles.com/free-animations/blockchain) |

The animations were downloaded as dotLottie files and are served locally from
`apps/web/public/animations`, so the site does not make third-party runtime requests.

## Video

The hero loop is **“Futuristic Network of Glowing Connections”** by Nicola Narracci on
[Pexels](https://www.pexels.com/video/futuristic-network-of-glowing-connections-35008786/),
used under the [Pexels license](https://www.pexels.com/license/). It is compressed to 720p and
served locally as `apps/web/public/video/hero-network.mp4`; the poster is a local WebP frame.

The cross-border corridor section uses **“Aerial view of the glass corporate buildings of a big
city at night”** by Ruben Velasco on
[Mixkit](https://mixkit.co/free-stock-video/aerial-view-of-the-glass-corporate-buildings-of-a-big-49845/),
used under the [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree). It is
compressed to 720p and served locally as `apps/web/public/video/corridors-city.mp4` with a local
WebP poster.

## Product research

Feature concepts and Bangladesh market context were informed by the public product pages of
[EPS](https://eps.com.bd/) and [SSLCOMMERZ](https://sslcommerz.com/) — payment methods, EMI,
Bangla QR, payment links, invoices, plugins and industry coverage. The copy, UI and
implementation here are original; no logos or copyrighted assets from either site are used.

## Software

- Next.js, React, Tailwind CSS, DaisyUI
- FastAPI, SQLAlchemy, Pydantic
- Hardhat, OpenZeppelin Contracts, ethers
- Recharts, Lucide
- `@lottiefiles/dotlottie-react` for Lottie playback
- `motion` for scroll, reveal and spring interactions
- `animejs` for the settlement pipeline and dashboard chart draw
- `three` for the permissioned proof lattice
- `lenis` for smooth scrolling

## Brand and data

The BD Blockchain AnchorPay brand, demo merchant (Nokshi Mart), payment data and screenshots are
illustrative. The project is a reference implementation, not a licensed payment service.
