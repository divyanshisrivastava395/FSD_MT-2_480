const express = require("express");
const router = express.Router();

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

// POST - Place an order
router.post("/", async (req, res) => {
    try {
        const { userId } = req.body;

        const cart = await Cart.findOne({ userId });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                message: "Cart is empty"
            });
        }

        const orderItems = [];

        for (const item of cart.items) {
            const product = await Product.findById(item.productId);

            if (!product || product.stock < item.quantity) {
                return res.status(400).json({
                    message: "Product unavailable or insufficient stock"
                });
            }

            orderItems.push({
                productId: product._id,
                quantity: item.quantity,
                price: product.price
            });
        }

        const totalAmount = orderItems.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        const order = await Order.create({
            userId,
            items: orderItems,
            totalAmount
        });

        for (const item of orderItems) {
            await Product.findByIdAndUpdate(
                item.productId,
                { $inc: { stock: -item.quantity } }
            );
        }

        await Cart.findOneAndDelete({ userId });

        res.status(201).json(order);

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// GET - Get all orders
router.get("/", async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("items.productId");

        res.status(200).json(orders);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// GET - Get order by ID
router.get("/:id", async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate("items.productId");

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json(order);

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// PUT - Update order status
router.put("/:id", async (req, res) => {
    try {
        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true, runValidators: true }
        );

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json(order);

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

module.exports = router;