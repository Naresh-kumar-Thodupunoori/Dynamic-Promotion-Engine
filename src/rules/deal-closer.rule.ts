import { RuleContext, IRewardRule, RuleEvaluationResult } from './types';

const BOOST_RATE = 0.03;

export class DealCloserRule implements IRewardRule {
  readonly id = 'deal-closer';
  readonly name = 'Deal Closer';

  async evaluate(context: RuleContext): Promise<RuleEvaluationResult> {
    const orders = await context.giftCardOrders.findByUserId(context.user.userId);
    const pendingOrder = orders.find((order) => order.paymentStatus === 'pending');

    if (pendingOrder) {
      return {
        applies: true,
        boostRate: BOOST_RATE,
        reason: `Gift card order ${pendingOrder.orderId} is pending payment (+3%).`,
      };
    }

    return {
      applies: false,
      boostRate: BOOST_RATE,
      reason: 'No pending gift card purchase orders.',
    };
  }
}
