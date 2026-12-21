export interface RazorpayOrderData {
  keyId: string;
  orderId: string;
  amount: number;
  currency?: string;
  name?: string;
  description?: string;
}

export function openRazorpayCheckout(
  order: RazorpayOrderData,
  onSuccess: (res: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void
) {
  const loadAndOpen = () => {
    const Rzp = (window as unknown as { Razorpay?: new (opts: unknown) => { open: () => void } }).Razorpay;
    if (!Rzp) return;
    const rzp = new Rzp({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency || "INR",
      name: order.name || "Dating App",
      description: order.description || "Coin Recharge",
      order_id: order.orderId,
      handler: onSuccess,
      theme: { color: "#9333ea" },
    });
    rzp.open();
  };

  if (typeof window === "undefined") return;
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
    loadAndOpen();
    return;
  }

  const script = document.createElement("script");
  script.src = "https://checkout.razorpay.com/v1/checkout.js";
  script.async = true;
  script.onload = loadAndOpen;
  document.body.appendChild(script);
}
