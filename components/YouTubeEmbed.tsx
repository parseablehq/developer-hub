interface YouTubeEmbedProps {
  src: string;
  title: string;
}

export function YouTubeEmbed({ src, title }: YouTubeEmbedProps) {
  return (
    <iframe
      src={src}
      title={title}
      width={560}
      height={315}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}
