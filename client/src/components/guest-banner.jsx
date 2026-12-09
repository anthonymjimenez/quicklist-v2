import { useState } from "react";
import { Button } from "reactstrap";
import ClearGuestDataModal from "../modals/clear-guest-data-modal";

const GuestBanner = () => {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="guest-bar">
      <span>Guest mode: your lists are saved in this browser only.</span>
      <Button color="link" className="text-nowrap" onClick={() => setConfirming(true)}>
        Clear my data
      </Button>
      {confirming && <ClearGuestDataModal close={() => setConfirming(false)} />}
    </div>
  );
};

export default GuestBanner;
