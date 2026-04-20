import React, { useContext } from "react";
import { AppContext } from "~/AppContext";
import { InlineIcon } from "@iconify/react";
import bxsMoon from '@iconify/icons-bx/bxs-moon';
import bxsSun from '@iconify/icons-bx/bxs-sun';

import { format } from "date-fns";
import styles from "./styles.css";

/**
 * Sunrise / Sunset component
 *
 * @returns {JSX.Element} Sunrise / Sunset component
 */
const SunRiseSet = () => {
  const { sunriseTime, sunsetTime, clockTime, timePreference, locationOffset } = useContext(AppContext);
  if (sunriseTime && sunsetTime) {
    let sunriseDate = new Date(sunriseTime);
    let sunsetDate = new Date(sunsetTime);

    if (timePreference === "local" && locationOffset !== undefined) {
      const browserOffsetMs = new Date().getTimezoneOffset() * 60 * 1000;
      sunriseDate = new Date(sunriseDate.getTime() + (locationOffset * 1000) + browserOffsetMs);
      sunsetDate = new Date(sunsetDate.getTime() + (locationOffset * 1000) + browserOffsetMs);
    }

    return (
      <div className={styles.container}>
        <div>
          <InlineIcon icon={bxsSun} />
          <span>
            {format(sunriseDate, clockTime === "12" ? "p" : "HH:mm")}
          </span>
        </div>
        <div>
          <InlineIcon icon={bxsMoon} />
          <span>
            {format(sunsetDate, clockTime === "12" ? "p" : "HH:mm")}
          </span>
        </div>
      </div>
    );
  } else {
    return null;
  }
};

export default SunRiseSet;
