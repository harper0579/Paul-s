import type { ImgHTMLAttributes } from "react";

const RESPONSIVE_WIDTHS = [480, 768, 1024, 1200, 1600] as const;

type ResponsiveImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "srcSet" | "src" | "loading"> & {
  src: string;
  priority?: boolean;
  sizes?: string;
};

function optimizedPath(src: string, width: number, format: "avif" | "webp") {
  const match = src.match(/^(.*)\/([^/]+)\.([^.]+)$/);
  if (!match) return src;
  const [, directory, filename] = match;
  return `${directory}/optimized/${filename}-${width}.${format}`;
}

function responsiveSrcSet(src: string, format: "avif" | "webp") {
  return RESPONSIVE_WIDTHS.map((width) => `${optimizedPath(src, width, format)} ${width}w`).join(", ");
}

export function ResponsiveImage({ src, alt, priority = false, sizes = "100vw", ...props }: ResponsiveImageProps) {
  return (
    <picture>
      <source type="image/avif" srcSet={responsiveSrcSet(src, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={responsiveSrcSet(src, "webp")} sizes={sizes} />
      <img
        {...props}
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
    </picture>
  );
}
