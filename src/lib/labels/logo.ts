// Images for labels, in the format PdfImage describes.
// The PLUQR logo: 240 × 80 px, 1 bit per pixel (0 = black), Flate-compressed, base64.
// Made from public/pluqr-logo-optimized.webp; thermal label printers print black only,
// so the green letters are solid and the gold Q is a light dot pattern with a black outline.
import type { PdfImage } from './pdf.ts';

export const labelLogo: PdfImage = {
  width: 240,
  height: 80,
  data: 'eNp9lr9v00AUx88ywkuFp0gMqPc3IFZUd0EdS9ScMpaNlY0FYS/MDIiJIf8JdSWqjhVDN6SGIc1GHEVVHcW5x/e9sxPHSXz5cc598vW9e/feOxNttSymlnYdtNFOtwUWcdFC/5pebWLlb0pDogidUriglLtUr+ilMQZ0qJQisvj2KMH/MphqPRrQtcWdE4xryvGtYgWSYobCo47p9JwIgxl3hzx34hHlPsX2/VymVRjk+6tna2pN7+qspIqNUuoJU7YClOaDR3ITqjiRrqJZYM1Zp1/RqKReRQu6j6HNdtO5OTD9iuomXdBLWmm1qqh1dGrerLVhk45JO61vhYZ5nY7g5jOmcL4KYBjV6QQbsXB0yDRmj29ou0w1PgGPpRtaqxeO5ipIlOxlTfv2UuaN4OuAfV+n93o2n23QjP1c0uz2pOjvo/5scGM/Omq3adbR1N9Hg0e6oFcbd85r9AEB+W0X5StoY/rBQ02rhI5MTL/30gmC+Q9HXSS+qiiVWgTzL6bs57BBw4kl+hfjTis6rFHWjjQo7+AWZe3kGr8CbKxO3A5uaruct1Y5mtS1SPzJ0uUgx3NMqq410PbWVBeSjJUWOl5zUuaRn9apaOFroVTmwqaWvt4kriY0qNhsjsNEjNnS8nrx5vFwj9acuqrSoEFdW67r6Zqy9gpa54PEVZUVfYT2Dm+X04mrSEFZVYIHFMlbY87V+s5Ha8pxJdrnZf4pZSua+VP46bsxh+oF566s2rqKFIMuEM8XRD8xm6z3WGnr7GM6Nxql0hxxRQlkjEoa0dCf0x2X2NeIGvGzULFeU+otzWmB9P+kwlR2UKhyxTzxljRGibWgwzI2mHLBDNAXpjs1pperEHEcVlTaByyOCqxumUuhCjYo2mfDrZsJ9Zs0ltNmBgpDvCblxRpzAmp30QFrJ1zrtqnHm4vtzVzYNKhPY9aO8500oKnYXEiNbdKQ5u4clQx189KKaipkwRHOvkx5qaI6RQ2LeGCQco0tqUTIOwkl+iJGp5z//tBjyuedJ2ULpzNeNBlGnP+5PALAxDQgnpavD6Ad8tGs68d2Xp7iLh32NQtty4NB1KZFQLdpb/Da30bmvIVO3S7ve5jpRW0PQqrs/wMRq0zM',
};

// QR code for https://pluqr.nl (25 × 25 modules, error correction M), made once with the qrcode package.
export const labelQr: PdfImage = {
  width: 25,
  height: 25,
  data: 'eNoBZACb/wEpQH99uN9/RcXRf0UPUX9FB9F/fW/ffwFVQH//av//dFqDf9tQcv9ohln/Dm28/3TImH9f9jb/zcBh/9tL5P8c0gH//xl3/wE/V/99tHD/RSkBf0W3DH9FoFr/fcug/wFSnH8xVDTS',
};
