export const CrownSVG = ({
  width = 16,
  className,
}: {
  width?: number;
  className?: string;
}) => (
  <svg
    width={width}
    className={className}
    viewBox="0 0 800 518"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M421.565 5.16027C431.503 10.2027 439.339 18.5928 443.589 28.8706L532.899 244.828L716.337 21.3116C732.67 1.40996 762.298 -1.68893 782.514 14.3899C793.572 23.1849 800 36.43 800 50.425V448.158C800 486.536 768.396 517.647 729.412 517.647H70.5882C31.6035 517.647 0 486.536 0 448.158V50.4142C0 24.829 21.0689 4.08821 47.0588 4.08821C61.2736 4.08821 74.7255 10.4136 83.6598 21.2976L267.147 244.827L356.417 28.8767C365.746 6.30709 391.095 -5.10167 414.284 2.1936L417.742 3.42903L421.565 5.16027Z"
      fill="url(#paint0_linear_860_1994)"
    />
    <defs>
      <linearGradient
        id="paint0_linear_860_1994"
        x1="40000"
        y1="0"
        x2="40000"
        y2="51764.7"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#FFC923" />
        <stop offset="1" stopColor="#FFAD41" />
      </linearGradient>
    </defs>
  </svg>
);
