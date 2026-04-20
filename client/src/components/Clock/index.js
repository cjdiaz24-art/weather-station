import React, { useEffect, useState, useContext } from "react";
import { AppContext } from "~/AppContext";
import { format } from "date-fns";
import styles from "./styles.css";
import SunRiseSet from "~/components/SunRiseSet";

/**
 * Displays time and date
 *
 * @returns {JSX.Element} Clock component
 */
const Clock = () => {
  const { clockTime, timePreference, locationOffset } = useContext(AppContext);
  const [date, setDate] = useState(new Date().getTime());

  useEffect(() => {
    const clockInterval = setInterval(() => {
      let now = Date.now();
      if (timePreference === "local" && locationOffset !== undefined) {
        // Shift time to display location-local time using viewer's local format
        // 1. Get UTC time
        // 2. Add target location offset
        // 3. Add browser offset (to cancel browser's own conversion in format())
        const browserOffsetMs = new Date().getTimezoneOffset() * 60 * 1000;
        now = now + (locationOffset * 1000) + browserOffsetMs;
      }
      setDate(now);
    }, 1000);
    return () => {
      clearInterval(clockInterval);
    };
  }, [timePreference, locationOffset]);

  return (
    <div>
      <div className={styles.date}>
        {format(date, "cccc").toUpperCase()}{" "}
        {format(date, "LLLL").toUpperCase()} {format(date, "d")}
      </div>
      <div className={styles.time}>{format(date, clockTime === "12" ? "p" : "HH:mm")}</div>
      <div className={styles.sunRiseSetContainer}>
        <SunRiseSet/>
      </div>
    </div>
  );
};

export default Clock;
