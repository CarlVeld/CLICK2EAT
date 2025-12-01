"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ShoppingCart, LogOut, Clock, Plus, Minus, Trash2, User, Check } from "lucide-react"
import { collection, onSnapshot, addDoc, serverTimestamp, query, where } from "firebase/firestore"
import { db, auth } from "@/lib/firebase"
import type { MenuItem, OrderItem, Order } from "@/types"
import { format } from "date-fns"
import { signOut } from "firebase/auth"

interface MenuScreenProps {
  user: any
}

export default function MenuScreen({ user }: MenuScreenProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [cart, setCart] = useState<OrderItem[]>([])
  const [showCart, setShowCart] = useState(false)
  const [showOrders, setShowOrders] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [showOrderSuccess, setShowOrderSuccess] = useState(false)
  const [lastOrderNumber, setLastOrderNumber] = useState<number | null>(null)
  const [userOrders, setUserOrders] = useState<Order[]>([])
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null)

  const categories = ["All", "Meals", "Snacks", "Drinks", "Desserts"]

  useEffect(() => {
    // Listen to menu items
    const unsubscribe = onSnapshot(collection(db, "menuItems"), (snapshot) => {
      const items: MenuItem[] = []
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as MenuItem)
      })
      setMenuItems(items)
    })

    return () => unsubscribe()
  }, [])

  useEffect(() => {
    console.log("[v0] Setting up orders listener for user:", user.uid)
    const q = query(collection(db, "orders"), where("userId", "==", user.uid))

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        console.log("[v0] Orders snapshot received, count:", snapshot.size)
        const orders: Order[] = []
        snapshot.forEach((doc) => {
          const data = doc.data()
          console.log("[v0] Order data:", doc.id, data)
          orders.push({
            id: doc.id,
            ...data,
            orderTime: data.orderTime?.toDate(),
            completedTime: data.completedTime?.toDate(),
          } as Order)
        })
        orders.sort((a, b) => {
          const timeA = a.orderTime?.getTime() || 0
          const timeB = b.orderTime?.getTime() || 0
          return timeB - timeA
        })
        setUserOrders(orders)
        console.log("[v0] Total orders loaded:", orders.length)
      },
      (error) => {
        console.error("[v0] Error fetching orders:", error)
        console.error("[v0] Error details:", error.message, error.code)
      },
    )

    return () => unsubscribe()
  }, [user.uid])

  const addToCart = (item: MenuItem) => {
    const existingItem = cart.find((i) => i.menuItemId === item.id)
    if (existingItem) {
      setCart(cart.map((i) => (i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i)))
    } else {
      setCart([
        ...cart,
        {
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          image: item.image,
        },
      ])
    }
  }

  const removeFromCart = (menuItemId: string) => {
    const existingItem = cart.find((i) => i.menuItemId === menuItemId)
    if (existingItem && existingItem.quantity > 1) {
      setCart(cart.map((i) => (i.menuItemId === menuItemId ? { ...i, quantity: i.quantity - 1 } : i)))
    } else {
      setCart(cart.filter((i) => i.menuItemId !== menuItemId))
    }
  }

  const deleteFromCart = (menuItemId: string) => {
    setCart(cart.filter((i) => i.menuItemId !== menuItemId))
  }

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0)
  }

  const getTotalPreparationTime = () => {
    let maxTime = 0
    cart.forEach((cartItem) => {
      const menuItem = menuItems.find((m) => m.id === cartItem.menuItemId)
      if (menuItem && menuItem.preparationTime > maxTime) {
        maxTime = menuItem.preparationTime
      }
    })
    return maxTime
  }

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert("Your cart is empty!")
      return
    }

    try {
      console.log("[v0] Creating order for user:", user.uid)
      const orderNumber = Math.floor(Math.random() * 9000) + 1000
      const orderData = {
        userId: user.uid,
        userName: user.name,
        userPhone: user.phone,
        items: cart,
        totalAmount: getTotalAmount(),
        status: "pending",
        preparationTime: getTotalPreparationTime(),
        orderTime: serverTimestamp(),
        orderNumber: orderNumber,
      }
      console.log("[v0] Order data to be created:", orderData)

      const docRef = await addDoc(collection(db, "orders"), orderData)
      console.log("[v0] Order created successfully with ID:", docRef.id)

      setLastOrderNumber(orderNumber)
      setShowOrderSuccess(true)
      setCart([])
      setShowCart(false)
    } catch (error) {
      console.error("[v0] Error placing order:", error)
      alert("Failed to place order. Please try again.")
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  const filteredMenuItems =
    selectedCategory === "All" ? menuItems : menuItems.filter((item) => item.category === selectedCategory)

  const completedOrdersCount = userOrders.filter((order) => order.status === "completed").length

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-green-50/30 to-white">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-lg border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">COOP MENU</h1>
              <p className="text-sm text-gray-600">Welcome, {user.name}</p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowProfile(true)}
                className="relative p-3 bg-white rounded-xl border border-gray-200 hover:bg-gray-50 transition-all"
              >
                <User size={24} className="text-gray-700" />
              </button>

              <button
                onClick={() => setShowOrders(true)}
                className="relative p-3 bg-white rounded-xl border border-gray-200 hover:bg-gray-50 transition-all"
              >
                <Clock size={24} className="text-gray-700" />
                {userOrders.filter((order) => order.status !== "completed").length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {userOrders.filter((order) => order.status !== "completed").length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setShowCart(true)}
                className="relative p-3 bg-green-500 rounded-xl hover:bg-green-600 transition-all shadow-lg"
              >
                <ShoppingCart size={24} className="text-white" />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {cart.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Categories */}
          <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-6 py-2 rounded-full font-medium whitespace-nowrap transition-all ${
                  selectedCategory === category
                    ? "bg-green-500 text-white shadow-lg"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Items Grid */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredMenuItems
            .filter((item) => item.available)
            .map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ y: -8 }}
                className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-xl transition-all duration-300"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={item.image || "/placeholder.svg?height=200&width=300"}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-3 py-1 rounded-full">
                    <span className="text-green-600 font-bold text-sm">₱{item.price}</span>
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-lg text-gray-900 mb-1">{item.name}</h3>
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">{item.description}</p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-gray-500 text-sm">
                      <Clock size={14} />
                      <span>{item.preparationTime} mins</span>
                    </div>

                    <button
                      onClick={() => addToCart(item)}
                      className="px-4 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-all font-medium shadow-md hover:shadow-lg"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
        </div>
      </div>

      <AnimatePresence>
        {showOrderSuccess && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
              onClick={() => setShowOrderSuccess(false)}
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ type: "spring", damping: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
              >
                <div className="text-center">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check size={40} className="text-green-600" />
                  </div>

                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Successful!</h2>

                  <div className="bg-gray-50 rounded-xl p-4 mb-4">
                    <p className="text-sm text-gray-600 mb-1">Receipt ID</p>
                    <p className="text-3xl font-bold text-green-600">#{lastOrderNumber}</p>
                  </div>

                  <p className="text-gray-600 mb-6">
                    Your order has been placed successfully. You can track your order status in My Orders.
                  </p>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowOrderSuccess(false)}
                      className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all"
                    >
                      Continue Shopping
                    </button>
                    <button
                      onClick={() => {
                        setShowOrderSuccess(false)
                        setShowOrders(true)
                      }}
                      className="flex-1 px-6 py-3 bg-green-500 text-white rounded-xl font-medium hover:bg-green-600 transition-all shadow-lg"
                    >
                      View Orders
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Cart Sidebar */}
      <AnimatePresence>
        {showCart && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCart(false)}
              className="fixed inset-0 bg-black/50 z-40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Your Cart</h2>
                  <button onClick={() => setShowCart(false)} className="text-gray-500 hover:text-gray-700">
                    ✕
                  </button>
                </div>

                {cart.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingCart size={64} className="mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600">Your cart is empty</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4 mb-6">
                      {cart.map((item) => (
                        <div key={item.menuItemId} className="flex gap-4 bg-gray-50 p-4 rounded-xl">
                          <img
                            src={item.image || "/placeholder.svg"}
                            alt={item.name}
                            className="w-20 h-20 object-cover rounded-lg"
                          />
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{item.name}</h3>
                            <p className="text-green-600 font-bold">₱{item.price}</p>
                            <div className="flex items-center gap-3 mt-2">
                              <button
                                onClick={() => removeFromCart(item.menuItemId)}
                                className="w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-lg hover:bg-gray-100"
                              >
                                <Minus size={16} className="text-gray-700" />
                              </button>
                              <span className="font-bold text-gray-900">{item.quantity}</span>
                              <button
                                onClick={() => addToCart(menuItems.find((m) => m.id === item.menuItemId)!)}
                                className="w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-lg hover:bg-gray-100"
                              >
                                <Plus size={16} className="text-gray-700" />
                              </button>
                              <button
                                onClick={() => deleteFromCart(item.menuItemId)}
                                className="ml-auto text-red-500 hover:text-red-400"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-gray-200 pt-4 space-y-3">
                      <div className="flex justify-between text-gray-900">
                        <span>Subtotal</span>
                        <span className="font-bold">₱{getTotalAmount()}</span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>Prep Time</span>
                        <span>{getTotalPreparationTime()} mins</span>
                      </div>
                      <button
                        onClick={handleCheckout}
                        className="w-full py-4 bg-green-500 text-white font-bold rounded-xl hover:bg-green-600 transition-all duration-300"
                      >
                        Checkout - ₱{getTotalAmount()}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Orders Sidebar */}
      <AnimatePresence>
        {showOrders && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOrders(false)}
              className="fixed inset-0 bg-black/50 z-40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">My Orders</h2>
                  <button onClick={() => setShowOrders(false)} className="text-gray-500 hover:text-gray-700">
                    ✕
                  </button>
                </div>

                {userOrders.length === 0 ? (
                  <div className="text-center py-12">
                    <Clock size={64} className="mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600">No orders yet</p>
                    <p className="text-sm text-gray-400 mt-2">Your orders will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {userOrders.map((order) => (
                      <div
                        key={order.id}
                        className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200 hover:border-green-500 transition-all"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-bold text-gray-900">Order #{order.orderNumber}</span>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              order.status === "pending"
                                ? "bg-yellow-100 text-yellow-700"
                                : order.status === "preparing"
                                  ? "bg-blue-100 text-blue-700"
                                  : order.status === "ready"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {order.status.toUpperCase()}
                          </span>
                        </div>

                        <div className="space-y-2 mb-3">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-sm text-gray-600">
                              <span>
                                {item.name} x{item.quantity}
                              </span>
                              <span>₱{item.price * item.quantity}</span>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-gray-200 pt-3 flex justify-between items-center mb-3">
                          <div className="text-sm text-gray-600">
                            {order.orderTime && format(order.orderTime, "MMM dd, h:mm a")}
                          </div>
                          <div className="font-bold text-green-600">₱{order.totalAmount}</div>
                        </div>

                        {order.status === "preparing" && (
                          <div className="mb-3 flex items-center gap-2 text-sm text-blue-600">
                            <Clock size={16} className="animate-pulse" />
                            <span>Ready in ~{order.preparationTime} mins</span>
                          </div>
                        )}

                        <button
                          onClick={() => setTrackingOrder(order)}
                          className="w-full py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <Clock size={18} />
                          Track Order
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {trackingOrder && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTrackingOrder(null)}
              className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-gray-900">Track Order</h3>
                  <button onClick={() => setTrackingOrder(null)} className="text-gray-500 hover:text-gray-700">
                    ✕
                  </button>
                </div>

                <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-4 mb-6 text-white">
                  <p className="text-sm opacity-90">Order Number</p>
                  <p className="text-3xl font-bold">#{trackingOrder.orderNumber}</p>
                </div>

                <div className="space-y-6 mb-6">
                  {/* Order Timeline */}
                  <div className="relative">
                    {/* Pending */}
                    <div className="flex items-start gap-4 mb-6">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          trackingOrder.status === "pending" ||
                          trackingOrder.status === "preparing" ||
                          trackingOrder.status === "ready" ||
                          trackingOrder.status === "completed"
                            ? "bg-green-500 text-white"
                            : "bg-gray-200 text-gray-400"
                        }`}
                      >
                        {trackingOrder.status === "pending" ||
                        trackingOrder.status === "preparing" ||
                        trackingOrder.status === "ready" ||
                        trackingOrder.status === "completed"
                          ? "✓"
                          : "1"}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900">Order Placed</h4>
                        <p className="text-sm text-gray-500">
                          {trackingOrder.orderTime && format(trackingOrder.orderTime, "MMM dd, h:mm a")}
                        </p>
                      </div>
                    </div>

                    {/* Preparing */}
                    <div className="flex items-start gap-4 mb-6 relative">
                      <div
                        className={`absolute left-5 -top-6 w-0.5 h-6 ${
                          trackingOrder.status === "preparing" ||
                          trackingOrder.status === "ready" ||
                          trackingOrder.status === "completed"
                            ? "bg-green-500"
                            : "bg-gray-200"
                        }`}
                      />
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          trackingOrder.status === "preparing" ||
                          trackingOrder.status === "ready" ||
                          trackingOrder.status === "completed"
                            ? "bg-green-500 text-white"
                            : "bg-gray-200 text-gray-400"
                        }`}
                      >
                        {trackingOrder.status === "preparing" ||
                        trackingOrder.status === "ready" ||
                        trackingOrder.status === "completed"
                          ? "✓"
                          : "2"}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900">Preparing</h4>
                        <p className="text-sm text-gray-500">
                          {trackingOrder.status === "preparing" && `Ready in ~${trackingOrder.preparationTime} mins`}
                          {(trackingOrder.status === "ready" || trackingOrder.status === "completed") &&
                            "Order prepared"}
                          {trackingOrder.status === "pending" && "Waiting to start"}
                        </p>
                      </div>
                    </div>

                    {/* Ready */}
                    <div className="flex items-start gap-4 mb-6 relative">
                      <div
                        className={`absolute left-5 -top-6 w-0.5 h-6 ${
                          trackingOrder.status === "ready" || trackingOrder.status === "completed"
                            ? "bg-green-500"
                            : "bg-gray-200"
                        }`}
                      />
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          trackingOrder.status === "ready" || trackingOrder.status === "completed"
                            ? "bg-green-500 text-white animate-pulse"
                            : "bg-gray-200 text-gray-400"
                        }`}
                      >
                        {trackingOrder.status === "ready" || trackingOrder.status === "completed" ? "✓" : "3"}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900">Ready for Pickup</h4>
                        <p className="text-sm text-gray-500">
                          {trackingOrder.status === "ready" ? "Your order is ready!" : "Almost there"}
                        </p>
                      </div>
                    </div>

                    {/* Completed */}
                    <div className="flex items-start gap-4 relative">
                      <div
                        className={`absolute left-5 -top-6 w-0.5 h-6 ${
                          trackingOrder.status === "completed" ? "bg-green-500" : "bg-gray-200"
                        }`}
                      />
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          trackingOrder.status === "completed" ? "bg-green-500 text-white" : "bg-gray-200 text-gray-400"
                        }`}
                      >
                        {trackingOrder.status === "completed" ? "✓" : "4"}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900">Completed</h4>
                        <p className="text-sm text-gray-500">
                          {trackingOrder.status === "completed" && trackingOrder.completedTime
                            ? format(trackingOrder.completedTime, "MMM dd, h:mm a")
                            : "Enjoy your meal!"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 mb-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Order Items</h4>
                  <div className="space-y-2">
                    {trackingOrder.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span className="text-gray-600">
                          {item.name} x{item.quantity}
                        </span>
                        <span className="font-semibold text-gray-900">₱{item.price * item.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-gray-200 mt-3 pt-3 flex justify-between">
                    <span className="font-bold text-gray-900">Total</span>
                    <span className="font-bold text-green-600">₱{trackingOrder.totalAmount}</span>
                  </div>
                </div>

                <button
                  onClick={() => setTrackingOrder(null)}
                  className="w-full py-3 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl transition-colors"
                >
                  Close
                </button>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Profile Sidebar */}
      <AnimatePresence>
        {showProfile && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProfile(false)}
              className="fixed inset-0 bg-black/50 z-40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Profile</h2>
                  <button onClick={() => setShowProfile(false)} className="text-gray-500 hover:text-gray-700">
                    ✕
                  </button>
                </div>

                <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-6 mb-6 text-white">
                  <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mb-4 mx-auto">
                    <User size={40} className="text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-center">{user.name}</h3>
                  <p className="text-center text-green-100 mt-1">{user.isStudent ? "Student" : "Customer"}</p>
                </div>

                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500 mb-1">Phone Number</p>
                    <p className="text-lg font-semibold text-gray-900">{user.phone}</p>
                  </div>

                  {user.isStudent && user.lrn && (
                    <div className="bg-gray-50 rounded-xl p-4">
                      <p className="text-sm text-gray-500 mb-1">LRN</p>
                      <p className="text-lg font-semibold text-gray-900">{user.lrn}</p>
                    </div>
                  )}

                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500 mb-1">Account Type</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {user.isAdmin ? "Administrator" : user.isStudent ? "Student" : "Regular Customer"}
                    </p>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500 mb-1">Total Orders</p>
                    <p className="text-lg font-semibold text-gray-900">{userOrders.length}</p>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500 mb-1">Completed Orders</p>
                    <p className="text-lg font-semibold text-gray-900">{completedOrdersCount}</p>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="w-full mt-6 py-4 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <LogOut size={20} />
                  Logout
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
