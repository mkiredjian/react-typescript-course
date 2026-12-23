import { useState } from "react";
import Feedback from "./Feedback";
import IconButton from "./IconButton";
import Notice from "./Notice";
import { paymentIds, paymentMethods } from "./payments";
import type { PaymentId } from "./payments";

const AMOUNT = 12000;
const formatMoney = (cents: number) => `€${(cents / 100).toFixed(2)}`;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 400));

function SolidDemo() {
  const [paymentId, setPaymentId] = useState<PaymentId>("invoice");
  const [isOpen, setIsOpen] = useState(true);
  const [works, setWorks] = useState(false);
  const fee = paymentMethods[paymentId].getFee(AMOUNT);

  async function sendFeedback() {
    await wait();
    if (!works) throw new Error("No connection");
  }

  return (
    <>
      <fieldset>
        <legend>Payment for {formatMoney(AMOUNT)}</legend>
        {paymentIds.map((id) => (
          <label key={id} style={{ marginRight: 12 }}>
            <input
              type="radio"
              name="payment"
              checked={id === paymentId}
              onChange={() => setPaymentId(id)}
            />{" "}
            {paymentMethods[id].label}
          </label>
        ))}
        <p>
          Fee: {formatMoney(fee)}, total: {formatMoney(AMOUNT + fee)}
        </p>
      </fieldset>
      {isOpen && (
        <Notice
          title="Tell us your opinion"
          icon="💬"
          actions={<IconButton label="Close" icon="✕" onClick={() => setIsOpen(false)} />}
        >
          <Feedback onSend={sendFeedback} />
          <label>
            <input
              type="checkbox"
              checked={works}
              onChange={(event) => setWorks(event.target.checked)}
            />{" "}
            The server works
          </label>
        </Notice>
      )}
    </>
  );
}

export default SolidDemo;
