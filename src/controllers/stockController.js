export const getStockPrice = (req, res) => {
    const symbol = req.params.symbol?.toUpperCase();
    if (!symbol) return res.status(400).json({ error: 'Stock symbol required' });

    // In a real app, this would call a third-party API like AlphaVantage or Yahoo Finance
    res.json({
        symbol,
        price: (Math.random() * 1000).toFixed(2),
        message: 'Successfully fetched stock price',
        userTier: req.user.role // Accessible because of the requireAuth middleware
    });
};
