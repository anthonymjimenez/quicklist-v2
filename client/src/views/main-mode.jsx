import React, { useEffect, useState } from "react";
import { Button } from "reactstrap";
import ErrorMessage from "../components/error-message";
import { addMainModeInterest, getMainModeInterest } from "../data/api";
import { loadJson, saveJson } from "../utils/browser-storage";
import { describeError } from "../utils/errors";

const COUNTED_KEY = "quicklist:counted-for-main-mode";

const describeCount = (count) =>
  `${count} ${count === 1 ? "person wants" : "people want"} this`;

const MainMode = () => {
  const [count, setCount] = useState(null);
  const [counted, setCounted] = useState(() => loadJson(COUNTED_KEY) === true);
  const [error, setError] = useState(false);

  // The notice still works without a count, so a failed load just hides the number.
  useEffect(() => {
    getMainModeInterest()
      .then(setCount)
      .catch(() => setCount(null));
  }, []);

  const countMeIn = async () => {
    try {
      setError(false);
      setCount(await addMainModeInterest());
      setCounted(true);
      saveJson(COUNTED_KEY, true);
    } catch (failure) {
      setError(describeError(failure));
    }
  };

  return (
    <div className="notice">
      <h2>Main mode is still being built</h2>
      <p>
        Main mode will add accounts, so your lists follow you across devices.
        Until then, Guest mode has every other feature and saves your lists in
        this browser.
      </p>
      <Button color="primary" disabled={counted} onClick={countMeIn}>
        {counted ? "Thanks, you're counted" : "I want this"}
      </Button>
      {count !== null && (
        <p className="mt-2" aria-live="polite">
          {describeCount(count)}
        </p>
      )}
      <ErrorMessage message={error} />
    </div>
  );
};

export default MainMode;
