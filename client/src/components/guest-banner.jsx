import React, { useState } from "react";
import { Alert, Button } from "reactstrap";
import ClearGuestDataModal from "../modals/clear-guest-data-modal";

const GuestBanner = () => {
  const [confirming, setConfirming] = useState(false);

  return (
    <Alert color="light" className="d-flex align-items-center justify-content-between">
      <small>
        Guest mode: your lists are saved in this browser only. Clearing your
        browser data erases them.
      </small>
      <Button
        size="sm"
        color="link"
        className="text-nowrap"
        onClick={() => setConfirming(true)}
      >
        Clear my data
      </Button>
      {confirming && (
        <ClearGuestDataModal close={() => setConfirming(false)} />
      )}
    </Alert>
  );
};

export default GuestBanner;
