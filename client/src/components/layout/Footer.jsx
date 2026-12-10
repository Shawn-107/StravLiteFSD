export default function Footer() {
  return (
    // The extra bottom space on phones keeps this clear of the bottom bar.
    <footer className="border-t border-line bg-white px-4 pt-6 pb-24 text-center text-sm text-muted md:pb-6">
      <p className="font-semibold text-ink">
        StravLite is a student project. It is not affiliated with Strava.
      </p>
      <p className="mt-1">
        All people and hazards are demonstration data. Switching demo users is not a secure sign-in.
      </p>
    </footer>
  );
}
