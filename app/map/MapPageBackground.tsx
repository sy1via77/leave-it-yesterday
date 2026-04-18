export default function MapPageBackground() {
  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "url('/images/mapbg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(246, 250, 247, 0.78) 0%, rgba(241, 247, 243, 0.74) 55%, rgba(245, 250, 247, 0.8) 100%)",
        }}
      />
    </>
  );
}
