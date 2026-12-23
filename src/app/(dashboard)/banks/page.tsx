'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';
import { usePagination } from '@/components/pagination';
import { SupportedBank } from '@/lib/types';
import {
  Wallet,
  Building,
  Plus,
  RefreshCw,
  Edit2,
  Trash2,
  Loader2,
  X,
} from 'lucide-react';

export default function BanksPage() {
  const queryClient = useQueryClient();
  const [typeFilter, setTypeFilter] = useState<'all' | 'bank' | 'wallet'>('all');
  const [editingBank, setEditingBank] = useState<SupportedBank | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: banks, isLoading } = useQuery({
    queryKey: ['banks'],
    queryFn: () => adminApi.listBanks(),
  });

  const createMutation = useMutation({
    mutationFn: (bank: Partial<SupportedBank>) => adminApi.createBank(bank),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banks'] });
      setIsCreating(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, bank }: { id: string; bank: Partial<SupportedBank> }) =>
      adminApi.updateBank(id, bank),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banks'] });
      setEditingBank(null);
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: { isActive?: boolean; supportsSubscription?: boolean; supportsPos?: boolean } }) =>
      adminApi.updateBankStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteBank(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['banks'] });
      setDeletingId(null);
    },
  });

  const syncMutation = useMutation({
    mutationFn: () => adminApi.syncChekiBanks(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['banks'] }),
  });

  const filtered = (banks || []).filter((b) => {
    if (typeFilter === 'all') return true;
    return b.type === typeFilter;
  });
  const { pageRows, footer } = usePagination(filtered);

  return (
    <div className="space-y-6">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Supported Banks & Wallets</h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure platform subscription deposit accounts and tenant POS digital payment options
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            <span>Sync from cheki</span>
          </button>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/30 transition-all self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payment Method</span>
          </button>
        </div>
      </div>

      {syncMutation.data && (
        <p className="text-xs text-emerald-400">
          {syncMutation.data.added.length
            ? `Added ${syncMutation.data.added.length}, switched off: ${syncMutation.data.added.join(', ')}.`
            : 'Nothing new: every bank and wallet from cheki is already listed.'}
        </p>
      )}
      {syncMutation.error && <p className="text-xs text-rose-400">{syncMutation.error.message}</p>}

      {/* Type Filter Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 self-start">
        {(['all', 'bank', 'wallet'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTypeFilter(t)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium capitalize transition-all cursor-pointer ${
              typeFilter === t
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t === 'all' ? 'All Providers' : t === 'bank' ? 'Commercial Banks' : 'Digital Wallets'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-indigo-500" />
          <p className="text-xs">Loading payment methods…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
          <Wallet className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-300">No payment methods found</p>
          <p className="text-xs text-slate-500 mt-1">Add a bank account or digital wallet to start collecting payments.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950 text-xs uppercase text-slate-400">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Account</th>
                  <th className="p-3">Used for</th>
                  <th className="p-3">Order</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((bank) => (
                  <tr key={bank.id} className="border-t border-slate-800 text-slate-200 hover:bg-slate-900">
                    <td className="p-3">
                      <span className="font-semibold text-white">{bank.name}</span>
                      <div className="font-mono text-xs text-slate-500">{bank.code}</div>
                    </td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5 capitalize">
                        {bank.type === 'wallet' ? <Wallet className="w-4 h-4 text-violet-400" /> : <Building className="w-4 h-4 text-indigo-400" />}
                        {bank.type}
                      </span>
                    </td>
                    <td className="p-3">
                      {bank.accountNumber && <div className="font-mono text-indigo-400">{bank.accountNumber}</div>}
                      {bank.merchantCode && <div className="font-mono text-violet-400">Till {bank.merchantCode}</div>}
                      {bank.accountName && <div className="text-xs text-slate-400">{bank.accountName}</div>}
                      {!bank.accountNumber && !bank.merchantCode && !bank.accountName && <span className="text-slate-600">—</span>}
                    </td>
                    <td className="p-3 text-xs">
                      {[bank.supportsSubscription && 'Subscriptions', bank.supportsPos && 'POS'].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="p-3">{bank.sortOrder}</td>
                    <td className="p-3">
                      <button
                        onClick={() => toggleStatusMutation.mutate({ id: bank.id, status: { isActive: !bank.isActive } })}
                        title="Toggle active status"
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                          bank.isActive
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {bank.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setEditingBank(bank)}
                          aria-label={`Edit ${bank.name}`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingId(bank.id)}
                          aria-label={`Delete ${bank.name}`}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {footer}
        </div>
      )}

      {/* Create / Edit Bank Modal */}
      {(isCreating || editingBank) && (
        <BankFormModal
          bank={editingBank}
          onClose={() => {
            setIsCreating(false);
            setEditingBank(null);
          }}
          onSave={(data) => {
            if (editingBank) {
              updateMutation.mutate({ id: editingBank.id, bank: data });
            } else {
              createMutation.mutate(data);
            }
          }}
          isLoading={createMutation.isPending || updateMutation.isPending}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-2">Delete Payment Method</h3>
            <p className="text-xs text-slate-400 mb-5">
              Are you sure you want to delete this payment provider? Tenants won&apos;t be able to pay with it.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeletingId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deletingId)}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 rounded-xl bg-red-600 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BankFormModal({
  bank,
  onClose,
  onSave,
  isLoading,
}: {
  bank: SupportedBank | null;
  onClose: () => void;
  onSave: (data: Partial<SupportedBank>) => void;
  isLoading: boolean;
}) {
  const [code, setCode] = useState(bank?.code || '');
  const [name, setName] = useState(bank?.name || '');
  const [type, setType] = useState<'bank' | 'wallet'>(bank?.type || 'bank');
  const [accountName, setAccountName] = useState(bank?.accountName || '');
  const [accountNumber, setAccountNumber] = useState(bank?.accountNumber || '');
  const [merchantCode, setMerchantCode] = useState(bank?.merchantCode || '');
  const [receiptUrlPattern, setReceiptUrlPattern] = useState(bank?.receiptUrlPattern || '');
  const [instructions, setInstructions] = useState(bank?.instructions || '');
  const [supportsSubscription, setSupportsSubscription] = useState(bank ? bank.supportsSubscription : true);
  const [supportsPos, setSupportsPos] = useState(bank ? bank.supportsPos : true);
  const [isActive, setIsActive] = useState(bank ? bank.isActive : true);
  const [sortOrder, setSortOrder] = useState(bank ? bank.sortOrder : 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      code: code.trim().toLowerCase(),
      name: name.trim(),
      type,
      accountName: accountName.trim() || null,
      accountNumber: accountNumber.trim() || null,
      merchantCode: merchantCode.trim() || null,
      receiptUrlPattern: receiptUrlPattern.trim() || null,
      instructions: instructions.trim() || null,
      supportsSubscription,
      supportsPos,
      isActive,
      sortOrder: Number(sortOrder),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-base font-bold text-white">
            {bank ? `Edit ${bank.name}` : 'Add Supported Bank or Wallet'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Provider Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. cbe, telebirr"
                required
                disabled={!!bank}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Provider Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'bank' | 'wallet')}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="bank">Commercial Bank</option>
                <option value="wallet">Digital Wallet</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Commercial Bank of Ethiopia (CBE)"
              required
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Account Holder Name</label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Nexora Tech PLC"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Account Number</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="1000123456789"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Till / Shortcode / Merchant Code</label>
              <input
                type="text"
                value={merchantCode}
                onChange={(e) => setMerchantCode(e.target.value)}
                placeholder="982341"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Sort Display Order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Receipt URL Verification Pattern <span className="text-slate-500">(use {'{id}'} for transaction ID)</span>
            </label>
            <input
              type="text"
              value={receiptUrlPattern}
              onChange={(e) => setReceiptUrlPattern(e.target.value)}
              placeholder="https://apps.cbe.com.et:100/BranchReceipt/{id}"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Deposit Instructions</label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Instructions displayed to users on the mobile deposit screen"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={supportsSubscription}
                onChange={(e) => setSupportsSubscription(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Supports Subscriptions</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={supportsPos}
                onChange={(e) => setSupportsPos(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Supports POS Checkout</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Active</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-md shadow-indigo-600/30 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Save Provider</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
