"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"

import { AlertCircle, CheckCircle, Clock } from "lucide-react"

type PageState = "search" | "results" | "not-found"

export default function MeuPedido() {
  const [activeTab, setActiveTab] = useState<"email" | "cpf">("email")
  const [searchValue, setSearchValue] = useState("")
  const [pageState, setPageState] = useState<PageState>("search")
  const [orders, setOrders] = useState<any[]>([])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchValue.trim()) return

    try {
      let url = ""

      if (activeTab === "email") {
        url = `/api/get-purchase-cl-mail?email=${encodeURIComponent(searchValue)}`
      } else {
        const cleanCPF = searchValue.replace(/\D/g, "")
        url = `/api/get-purchase-cl-doc?cpf=${cleanCPF}`
      }

      const res = await fetch(url)
      const data = await res.json()

      if (!res.ok || !data.ok || !data.sales?.length) {
        setPageState("not-found")
        return
      }

      setOrders(data.sales)
      setPageState("results")
    } catch {
      setPageState("not-found")
    }
  }

  const handleReset = () => {
    setSearchValue("")
    setOrders([])
    setPageState("search")
  }

  const formatCPF = (value: string) =>
    value
      .replace(/\D/g, "")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
      .slice(0, 14)

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <Link href="/" className="text-emerald-600 hover:text-emerald-700 font-medium">
            ← Voltar
          </Link>
        </div>

        <Card className="p-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Acompanhe seu Pedido</h1>
            <p className="text-muted-foreground">
              Consulte seus pedidos usando email ou CPF
            </p>
          </div>

          {/* SEARCH */}
          {pageState === "search" && (
            <form onSubmit={handleSearch} className="space-y-6">
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="email">Por Email</TabsTrigger>
                  <TabsTrigger value="cpf">Por CPF</TabsTrigger>
                </TabsList>

                <TabsContent value="email" className="mt-6">
                  <label className="text-sm font-medium">Email de compra</label>
                  <Input
                    type="email"
                    placeholder="seu@email.com"
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    className="h-12"
                  />
                </TabsContent>

                <TabsContent value="cpf" className="mt-6">
                  <label className="text-sm font-medium">CPF</label>
                  <Input
                    type="text"
                    placeholder="123.456.789-00"
                    value={searchValue}
                    onChange={(e) => setSearchValue(formatCPF(e.target.value))}
                    className="h-12"
                  />
                </TabsContent>
              </Tabs>

              <Button
                type="submit"
                className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                disabled={!searchValue.trim()}
              >
                Consultar Pedido
              </Button>
            </form>
          )}

          {/* RESULTS */}
          {pageState === "results" && (
            <div className="space-y-6">
              {orders.map((order) => {
                const customization = JSON.parse(order.messageCustomization || "{}")
                const isPending = order.status === "pending"

                return (
                  <Card
                    key={order.id}
                    className={`border ${
                      isPending
                        ? "bg-yellow-50 border-yellow-200"
                        : "bg-green-50 border-green-200"
                    }`}
                  >
                    {/* STATUS HEADER */}
                    <div className="flex items-start gap-4 p-4 border-b">
                      {isPending ? (
                        <Clock className="w-6 h-6 text-yellow-600 mt-0.5" />
                      ) : (
                        <CheckCircle className="w-6 h-6 text-green-600 mt-0.5" />
                      )}

                      <div>
                        <h2
                          className={`font-semibold ${
                            isPending ? "text-yellow-900" : "text-green-900"
                          }`}
                        >
                          {isPending ? "Pagamento pendente" : "Vídeo entregue"}
                        </h2>
                        <p
                          className={`text-sm ${
                            isPending ? "text-yellow-700" : "text-green-700"
                          }`}
                        >
                          {isPending
                            ? "O pagamento ainda não foi confirmado."
                            : "O vídeo já foi enviado para o seu email."}
                        </p>
                      </div>
                    </div>

                    {/* ORDER DETAILS */}
                    <div className="p-4 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">E-mail</span>
                        <span className="font-semibold">{order.buyerEmail}</span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Vídeo para</span>
                        <span className="font-semibold">
                          {customization.childName || "—"}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Data do Pedido</span>
                        <span className="font-semibold">
                          {new Date(order.createdAt).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                    </div>
                  </Card>
                )
              })}

              <Button onClick={handleReset} variant="outline" className="w-full">
                Nova Consulta
              </Button>
            </div>
          )}

          {/* NOT FOUND */}
          {pageState === "not-found" && (
            <div className="space-y-6">
              <Alert className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">
                  Nenhum pedido encontrado com os dados informados.
                </AlertDescription>
              </Alert>

              <Button onClick={handleReset} variant="outline" className="w-full">
                Nova Consulta
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
