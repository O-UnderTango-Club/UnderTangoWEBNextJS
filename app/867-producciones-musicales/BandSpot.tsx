export const bandSpotPoster = "/banda-spot/olhos-coloridos.jpg";
export const bandSpotSource = "/banda-spot/olhos-coloridos.mp4";

export default function BandSpot({ title, feature = false }: { title: string; feature?: boolean }) {
  return (
    <video
      aria-label={title}
      controls
      playsInline
      preload="none"
      poster={bandSpotPoster}
      width={720}
      height={900}
      style={{ display: "block", width: "100%", maxWidth: feature ? "420px" : "none", height: "auto", aspectRatio: "4 / 5", objectFit: "contain", background: "#08070a", borderRadius: "10px", marginInline: "auto" }}
    >
      <source src={bandSpotSource} type="video/mp4" />
      <a href={bandSpotSource}>{title}</a>
    </video>
  );
}
