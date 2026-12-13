import apiClient from "../index";
import {
  ShippingQuoteRequest,
  ShippingQuoteResponse,
} from "@/types/shipping-estimate";

/**
 * Fetches live carrier rates for a route, priced for the selected customer.
 *
 * Calls the staff route, which runs on the admin session. The wizard used to
 * call the customer route `/shipments/get-shipping-quote`; the server refuses
 * admin tokens there with a 401, and the response interceptor signed the admin
 * out, losing the form they had just filled. The response is the same, and its
 * `estimateId` still links the proxy shipment back to its quote.
 *
 * @param data - The customer, pickup/dropoff addresses and package list.
 * @returns The estimate id plus every available rate, and any carrier errors.
 */
export const getShippingQuote = async (
  data: ShippingQuoteRequest,
): Promise<ShippingQuoteResponse> => {
  const response = await apiClient.post<ShippingQuoteResponse>(
    "/admin/shipments/quote",
    data,
  );
  return response.data;
};
