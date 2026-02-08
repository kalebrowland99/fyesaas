import React, { useState, useEffect, useCallback, ChangeEvent, useMemo } from 'react';
import { supabase } from '../../lib/supabase'; // Adjust path as needed
import Modal from '../common/Modal'; // Adjust path as needed
import FormInput from '../common/FormInput'; // Assuming FormInputProps might not be explicitly exported or recognized by linter path
import FormButton from '../common/FormButton'; // Adjust path as needed
import Button from '../common/Button'; // Adjust path as needed
import Spinner from '../common/Spinner'; // Adjust path as needed
import { PlusCircleIcon, Trash2Icon } from 'lucide-react'; // For UI elements

// Types
interface LineItem {
    id: string; // For local list management (e.g., uuid)
    type: 'existing' | 'custom';
    description: string;
    quantity: number;
    unit_price_cents?: number; // For custom items
    price_id?: string; // For existing Stripe products/prices
    product_name?: string; // For display of existing products
}

interface StripeProduct {
    id: string;
    name: string;
    active: boolean;
    description?: string | null;
    default_price?: string | StripePrice;
    prices?: StripePrice[];
    images?: string[];
    created?: number;
}

interface StripePrice {
    id: string;
    unit_amount: number | null;
    currency: string;
    active?: boolean;
    product: string | { id: string; name: string; description: string | null };
}

interface StripeProductPrice {
    id: string; // Price ID
    product: {
        id: string;
        name: string;
        description: string | null;
    };
    unit_amount: number | null; // In cents
    currency: string;
}

interface InternalInvoiceCreationModalProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: string;
    clientId: string;
    clientName?: string;
    clientEmail?: string;
    onInvoiceCreated: (invoiceId: string, invoiceUrl?: string) => void;
}

const InternalInvoiceCreationModal: React.FC<InternalInvoiceCreationModalProps> = ({
    isOpen,
    onClose,
    projectId,
    clientId,
    clientName,
    clientEmail,
    onInvoiceCreated,
}) => {
    console.log('[InternalInvoiceModal] Props received:', { isOpen, projectId, clientId, clientName, clientEmail });
    const [lineItems, setLineItems] = useState<LineItem[]>([]);
    const [dueDate, setDueDate] = useState('');
    const [collectionMethod, setCollectionMethod] = useState<'send_invoice' | 'charge_automatically'>('send_invoice');
    const [invoiceDescription, setInvoiceDescription] = useState('');
    const [invoiceFooter, setInvoiceFooter] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [showAddProductModal, setShowAddProductModal] = useState(false);
    const [availableProducts, setAvailableProducts] = useState<StripeProductPrice[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isFetchingProducts, setIsFetchingProducts] = useState(false);

    const fetchStripeProducts = useCallback(async () => {
        setIsFetchingProducts(true);
        setError(null);
        try {
            console.log("[InternalInvoiceModal] Fetching Stripe products from API...");

            // Get Supabase URL from environment
            const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
            if (!supabaseUrl) {
                throw new Error('Supabase URL is not defined');
            }

            // Get current session for authentication
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                throw new Error('Not authenticated');
            }

            // Add timestamp to prevent caching
            const timestamp = new Date().getTime();
            const url = `${supabaseUrl}/functions/v1/stripe-invoice?resource=products&t=${timestamp}`;

            console.log("[InternalInvoiceModal] Calling products API:", url);
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'Content-Type': 'application/json'
                },
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch products: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            console.log("[InternalInvoiceModal] Products API response:", data);

            if (!data.data || !Array.isArray(data.data)) {
                console.warn("[InternalInvoiceModal] No products data returned from API");
                setAvailableProducts([]);
                return;
            }

            // Process the products and their prices into the expected format
            const formattedProducts: StripeProductPrice[] = [];

            data.data.forEach((product: StripeProduct) => {
                if (!product.active) return; // Skip inactive products

                // Handle prices - could be in product.prices or product.default_price
                const prices = product.prices || [];
                if (prices.length === 0 && product.default_price && typeof product.default_price === 'object') {
                    prices.push(product.default_price);
                }

                // Add each price as a separate item
                prices.forEach((price: StripePrice) => {
                    if (price.active === false) return; // Skip inactive prices

                    formattedProducts.push({
                        id: price.id,
                        product: {
                            id: product.id,
                            name: product.name,
                            description: product.description || null
                        },
                        unit_amount: price.unit_amount,
                        currency: price.currency
                    });
                });
            });

            console.log("[InternalInvoiceModal] Formatted products:", formattedProducts);
            setAvailableProducts(formattedProducts);

        } catch (err: any) {
            console.error('[InternalInvoiceModal] Error fetching Stripe products:', err);
            setError('Failed to load products: ' + (err.message || 'Unknown error'));
            setAvailableProducts([]);
        } finally {
            setIsFetchingProducts(false);
        }
    }, []);

    const resetForm = useCallback(() => {
        setLineItems([]);
        setDueDate('');
        setCollectionMethod('send_invoice');
        setInvoiceDescription('');
        setInvoiceFooter('');
        setError(null);
        setSearchTerm('');
        console.log('[InternalInvoiceModal] Form reset.');
    }, []);

    const handleClose = useCallback(() => {
        console.log('[InternalInvoiceModal] handleClose called.');
        resetForm();
        onClose();
    }, [onClose, resetForm]);

    const addCustomLineItem = () => {
        const newItem = {
            id: crypto.randomUUID(),
            type: 'custom' as 'custom',
            description: '',
            quantity: 1,
            unit_price_cents: 0,
        };
        setLineItems(prevItems => {
            const updatedItems = [...prevItems, newItem];
            console.log('[InternalInvoiceModal] addCustomLineItem. New items:', updatedItems);
            return updatedItems;
        });
    };

    const addExistingProductLineItem = (product: StripeProductPrice) => {
        const newItem = {
            id: crypto.randomUUID(),
            type: 'existing' as 'existing',
            price_id: product.id,
            product_name: product.product.name,
            description: product.product.name,
            quantity: 1,
            unit_price_cents: product.unit_amount || 0,
        };
        setLineItems(prevItems => {
            const updatedItems = [...prevItems, newItem];
            console.log('[InternalInvoiceModal] addExistingProductLineItem. Product:', product, 'New items:', updatedItems);
            return updatedItems;
        });
        setShowAddProductModal(false);
        setSearchTerm('');
    };

    const updateLineItem = (index: number, field: keyof LineItem, value: string | number) => {
        const updatedLineItems = lineItems.map((item, i) => {
            if (i === index) {
                const updatedItem = { ...item } as any;
                if (field === 'unit_price_cents' && typeof value === 'string') {
                    updatedItem[field] = Math.round(parseFloat(value) * 100); // Convert dollar string to cents
                } else if (field === 'quantity' && typeof value === 'string') {
                    updatedItem[field] = parseInt(value, 10) || 0;
                } else {
                    updatedItem[field] = value;
                }
                return updatedItem;
            }
            return item;
        });
        setLineItems(updatedLineItems);
        console.log(`[InternalInvoiceModal] updateLineItem. Index: ${index}, Field: ${String(field)}, Value: ${value}. Updated items:`, updatedLineItems);
    };

    const removeLineItem = (index: number) => {
        setLineItems(prevItems => {
            const updatedItems = prevItems.filter((_, i) => i !== index);
            console.log(`[InternalInvoiceModal] removeLineItem. Index: ${index}. Updated items:`, updatedItems);
            return updatedItems;
        });
    };

    const calculateTotal = () => {
        return lineItems.reduce((acc, item) => {
            const priceInCents = item.unit_price_cents || 0;
            return acc + (priceInCents * item.quantity);
        }, 0) / 100;
    };

    const handleSubmit = async () => {
        setError(null);
        console.log('[InternalInvoiceModal] handleSubmit initiated.');
        console.log('[InternalInvoiceModal] Current state for submission:', { lineItems, dueDate, collectionMethod, invoiceDescription, invoiceFooter, projectId });

        if (lineItems.length === 0) {
            setError('Please add at least one line item.');
            console.warn('[InternalInvoiceModal] Validation failed: No line items.');
            return;
        }
        if (!dueDate) {
            setError('Please select a due date.');
            console.warn('[InternalInvoiceModal] Validation failed: No due date.');
            return;
        }

        // Instead of validation, automatically change collection method if needed
        let finalCollectionMethod = collectionMethod;
        if (collectionMethod === 'send_invoice') {
            const selectedDate = new Date(dueDate);
            const today = new Date();
            const threeDaysFromNow = new Date();
            threeDaysFromNow.setDate(today.getDate() + 3);
            
            if (selectedDate < threeDaysFromNow) {
                console.log('[InternalInvoiceModal] Due date is less than 3 days in future, automatically changing to charge_automatically');
                finalCollectionMethod = 'charge_automatically';
            }
        }

        for (const item of lineItems) {
            if (item.type === 'custom' && !item.description.trim()) {
                const errorMsg = `Custom item at position ${lineItems.indexOf(item) + 1} needs a description.`;
                setError(errorMsg);
                console.warn('[InternalInvoiceModal] Validation failed:', errorMsg, item);
                return;
            }
            if (item.type === 'custom' && (item.unit_price_cents === undefined || item.unit_price_cents < 0)) {
                const errorMsg = `Custom item '${item.description || `#${lineItems.indexOf(item) + 1}`}' needs a valid unit price.`;
                setError(errorMsg);
                console.warn('[InternalInvoiceModal] Validation failed:', errorMsg, item);
                return;
            }
            if (item.quantity <= 0) {
                const errorMsg = `Item '${item.description || item.product_name || `#${lineItems.indexOf(item) + 1}`}' must have a quantity greater than 0.`;
                setError(errorMsg);
                console.warn('[InternalInvoiceModal] Validation failed:', errorMsg, item);
                return;
            }
        }

        const line_items_config = lineItems.map(item => {
            if (item.type === 'existing') {
                return {
                    type: 'existing',
                    price_id: item.price_id!,
                    quantity: item.quantity,
                };
            } else { // custom
                return {
                    type: 'custom',
                    description: item.description,
                    quantity: item.quantity,
                    unit_price_cents: item.unit_price_cents!,
                };
            }
        });

        setIsLoading(true);
        console.log('[InternalInvoiceModal] Calling supabase.functions.invoke("create-app-invoice") with payload:', {
            project_id: projectId,
            line_items_config,
            due_date: dueDate,
            collection_method: finalCollectionMethod,
            description: invoiceDescription,
            footer: invoiceFooter,
        });

        try {
            const { data, error: funcError } = await supabase.functions.invoke('create-app-invoice', {
                body: {
                    project_id: projectId,
                    line_items_config,
                    due_date: dueDate,
                    collection_method: finalCollectionMethod,
                    description: invoiceDescription,
                    footer: invoiceFooter,
                },
            });

            console.log('[InternalInvoiceModal] Response from "create-app-invoice":', { data, funcError });

            if (funcError) {
                console.error('[InternalInvoiceModal] Edge function returned an error object:', funcError);
                throw funcError;
            }
            // The Edge function returns { error: message, type } on failure, or { message, invoiceId, ... } on success
            if (data.error) {
                console.error("[InternalInvoiceModal] Error from create-app-invoice function (data.error):", data.error);
                const errorMessage = typeof data.error === 'string' ? data.error : (data.error.message || 'Failed to create invoice. Edge function returned an error.');
                throw new Error(errorMessage);
            }

            console.log('[InternalInvoiceModal] Invoice created successfully from modal, Edge function data:', data);
            if (data.invoiceId) {
                console.log(`[InternalInvoiceModal] Calling onInvoiceCreated with ID: ${data.invoiceId}, URL: ${data.invoiceUrl}`);
                
                // Dispatch a custom event with the invoice data
                const invoiceCreatedEvent = new CustomEvent('invoice_created', {
                    detail: {
                        invoiceId: data.invoiceId,
                        invoiceUrl: data.invoiceUrl,
                        scrollToStripeBoard: true
                    }
                });
                window.dispatchEvent(invoiceCreatedEvent);
                
                onInvoiceCreated(data.invoiceId, data.invoiceUrl);
                handleClose(); // This will also log
            } else {
                console.error('[InternalInvoiceModal] Invoice ID not found in success response from Edge function:', data);
                throw new Error('Invoice ID not found in success response.');
            }

        } catch (err: any) {
            console.error('[InternalInvoiceModal] Error in handleSubmit catch block:', err);
            setError(err.message || 'An unexpected error occurred while creating the invoice.');
        } finally {
            setIsLoading(false);
        }
    };

    const filteredProducts = useMemo(() => availableProducts.filter(p =>
        p.product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.product.description && p.product.description.toLowerCase().includes(searchTerm.toLowerCase()))
    ), [availableProducts, searchTerm])

    // Calculate minimum date - remove 3-day restriction
    const getMinDueDate = () => {
        // No minimum date restrictions
        return null;
    };

    useEffect(() => {
        if (isOpen) {
            // Auto-fetch products when the modal opens if none are loaded
            if (availableProducts.length === 0 && !isFetchingProducts) {
                console.log('[InternalInvoiceModal] Modal opened with no products loaded - auto-fetching');
                fetchStripeProducts();
            }
            console.log('[InternalInvoiceModal] Modal is open. Current line items:', lineItems.length);
        } else {
            console.log('[InternalInvoiceModal] Modal is closed.');
        }
    }, [isOpen, availableProducts.length, lineItems.length]);

    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title="Create New Invoice" maxWidth="xl">
            <div className="space-y-4 p-1">
                {clientName && <p className="text-sm text-gray-600">Client: {clientName} {clientEmail && `(${clientEmail})`}</p>}

                <div className="space-y-2">
                    <h3 className="text-lg font-medium">Line Items</h3>
                    {lineItems.map((item, index) => (
                        <div key={item.id} className="p-3 border rounded-md space-y-2 bg-gray-50 shadow-sm">
                            <div className="flex justify-between items-center">
                                <span className="text-sm font-semibold text-gray-700">
                                    {item.type === 'existing' ? `Product: ${item.product_name}` : 'Custom Item'}
                                </span>
                                <button onClick={() => removeLineItem(index)} className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-100">
                                    <Trash2Icon size={18} />
                                </button>
                            </div>
                            {item.type === 'custom' && (
                                <FormInput
                                    label="Description"
                                    name={`custom_desc_${index}`}
                                    value={item.description}
                                    onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                                    placeholder="Service or item description"
                                    type="text"
                                    required
                                />
                            )}
                            <div className="flex items-end space-x-2">
                                <div className="flex-grow">
                                    <FormInput
                                        label="Quantity"
                                        name={`quantity_${index}`}
                                        value={item.quantity.toString()}
                                        onChange={(e) => updateLineItem(index, 'quantity', e.target.value)}
                                        type="number"
                                        min={1}
                                        required
                                    />
                                </div>
                                {item.type === 'custom' && (
                                    <div className="flex-grow">
                                        <FormInput
                                            label="Unit Price ($)"
                                            name={`custom_price_${index}`}
                                            value={item.unit_price_cents !== undefined ? (item.unit_price_cents / 100).toFixed(2) : '0.00'}
                                            onChange={(e) => updateLineItem(index, 'unit_price_cents', e.target.value)}
                                            type="number"
                                            step="0.01"
                                            min={0}
                                            required
                                        />
                                    </div>
                                )}
                                {item.type === 'existing' && item.unit_price_cents !== undefined && (
                                    <div className="flex-grow">
                                        <label htmlFor={`existing_price_${index}`} className="block text-sm font-medium text-gray-700">Unit Price</label>
                                        <p id={`existing_price_${index}`} className="mt-1 text-sm text-gray-800 p-2 border border-gray-300 rounded-md bg-gray-100 h-[42px] flex items-center">
                                            ${(item.unit_price_cents / 100).toFixed(2)}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    <div className="flex space-x-2 pt-2">
                        <Button onClick={addCustomLineItem} size="sm" className="inline-flex items-center whitespace-nowrap">
                            <PlusCircleIcon size={16} className="mr-1" /> Add Custom Item
                        </Button>
                        <Button
                            onClick={() => {
                                setShowAddProductModal(true);
                            }}
                            size="sm"
                            disabled={isFetchingProducts}
                            className="inline-flex items-center whitespace-nowrap"
                        >
                            {isFetchingProducts ? <Spinner size="sm" /> : <><PlusCircleIcon size={16} className="mr-1" /> Add Existing Product</>}
                        </Button>
                    </div>
                </div>

                <div className="text-right font-semibold text-lg mt-4">
                    Total: ${calculateTotal().toFixed(2)}
                </div>

                <div className="space-y-3 pt-4 border-t mt-4">
                    <FormInput
                        label="Due Date"
                        name="due_date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        type="date"
                        // Remove min attribute to allow any date
                        required
                    />
                    <div>
                        <label htmlFor="collectionMethod" className="block text-sm font-medium text-gray-700">Collection Method</label>
                        <select
                            id="collectionMethod"
                            name="collectionMethod"
                            value={collectionMethod}
                            onChange={(e) => {
                                const newV = e.target.value as 'send_invoice' | 'charge_automatically';
                                console.log('[InternalInvoiceModal] Collection method changed to:', newV);
                                setCollectionMethod(newV);
                                // Remove the validation code for due date when changing collection method
                            }}
                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md shadow-sm"
                        >
                            <option value="send_invoice">Send invoice to client</option>
                            <option value="charge_automatically">Charge client automatically (if possible)</option>
                        </select>
                        {collectionMethod === 'send_invoice' && (
                            <p className="mt-1 text-xs text-amber-600">
                                Note: If you select a date less than 3 days in the future, collection method will automatically switch to "Charge automatically" due to Stripe restrictions.
                            </p>
                        )}
                        {collectionMethod === 'charge_automatically' && (
                            <p className="mt-1 text-xs text-gray-500">
                                Due date is not required with automatic charging and will not be included in the invoice.
                            </p>
                        )}
                    </div>
                    <FormInput
                        label="Invoice Memo / Description (Optional)"
                        name="invoice_description"
                        value={invoiceDescription}
                        onChange={(e) => {
                            const newV = e.target.value;
                            console.log('[InternalInvoiceModal] Invoice description changed to:', newV);
                            setInvoiceDescription(newV);
                        }}
                        type="textarea"
                        placeholder="E.g., Scope of work for Project X"
                    />
                    <FormInput
                        label="Invoice Footer (Optional)"
                        name="invoice_footer"
                        value={invoiceFooter}
                        onChange={(e) => {
                            const newV = e.target.value;
                            console.log('[InternalInvoiceModal] Invoice footer changed to:', newV);
                            setInvoiceFooter(newV);
                        }}
                        type="textarea"
                        placeholder="E.g., Thank you for your business!"
                    />
                </div>

                {error && <p className="mt-2 text-sm text-red-600 p-2 bg-red-50 rounded-md">Error: {error}</p>}

                <div className="flex justify-end space-x-3 pt-5">
                    <Button onClick={handleClose}>
                        Cancel
                    </Button>
                    <FormButton onClick={handleSubmit} isLoading={isLoading} disabled={isLoading || isFetchingProducts} className="min-w-[120px]">
                        {isLoading ? <Spinner size="sm" /> : 'Create Invoice'}
                    </FormButton>
                </div>
            </div>

            {showAddProductModal && (
                <Modal isOpen={showAddProductModal} onClose={() => { console.log('[InternalInvoiceModal] AddProductModal closing.'); setShowAddProductModal(false); setSearchTerm(''); }} title="Add Existing Product" maxWidth="lg">
                    <div className="space-y-3 p-1">
                        <FormInput
                            label="Search Products"
                            name="searchTerm"
                            value={searchTerm}
                            onChange={(e) => {
                                const newV = e.target.value;
                                console.log('[InternalInvoiceModal] Product search term changed to:', newV);
                                setSearchTerm(newV);
                            }}
                            placeholder="Enter product name or description"
                            type="text"
                        />
                        {isFetchingProducts && <div className="flex justify-center p-4"><Spinner /></div>}
                        <div className="max-h-60 overflow-y-auto space-y-2">
                            {!isFetchingProducts && filteredProducts.length > 0 && filteredProducts.map(p => (
                                <div
                                    key={p.id}
                                    className="p-3 border rounded-md hover:bg-gray-100 cursor-pointer shadow-sm"
                                    onClick={() => addExistingProductLineItem(p)}
                                >
                                    <p className="font-medium text-indigo-600">{p.product.name}</p>
                                    {p.product.description && <p className="text-xs text-gray-500">{p.product.description}</p>}
                                    <p className="text-sm text-gray-700">Price: ${(p.unit_amount! / 100).toFixed(2)} {p.currency.toUpperCase()}</p>
                                </div>
                            ))}
                            {!isFetchingProducts && filteredProducts.length === 0 && searchTerm && (
                                <p className="text-sm text-gray-500 text-center py-3">No products found matching "{searchTerm}".</p>
                            )}
                            {!isFetchingProducts && availableProducts.length === 0 && !searchTerm && (
                                <p className="text-sm text-gray-500 text-center py-3">No products loaded. Click button in main form to fetch.</p>
                            )}
                        </div>
                    </div>
                </Modal>
            )}
        </Modal>
    );
};

export default InternalInvoiceCreationModal; 