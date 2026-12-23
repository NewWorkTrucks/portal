/**
 * A `.subscribe()` callback that catches up after a rejoin, or after a first join that failed.
 * A clean first join is skipped, because the data was only just loaded.
 */
export function createRejoinHandler(reload: () => void): (subscriptionStatus: string) => void {
  let isFirstStatus = true;
  return (subscriptionStatus) => {
    if (subscriptionStatus === "SUBSCRIBED" && !isFirstStatus) {
      reload();
    }
    isFirstStatus = false;
  };
}
