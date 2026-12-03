import { Component } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RestService } from 'src/app/services/rest.service';
declare var bootstrap: any;
@Component({
  selector: 'app-salesorderview',
  templateUrl: './salesorderview.component.html',
  styleUrls: ['./salesorderview.component.css']
})
export class SalesorderviewComponent {

  AllSalesorders: any[] = [];
  UpdateSalesOrderform: FormGroup;

  constructor(private _rest: RestService, private _activatedroute: ActivatedRoute, private fb:FormBuilder) {
    this.UpdateSalesOrderform = this.fb.group({
      SalesOrder_id: [''],
      Customer_Name: [''],
      Company_Name: [''],
      Company_Address: [''],
      GST_No: [''],
      Delivery_Address: [''],
      SubTotal: [''],
      Discount_Amount: [''],
      Total_Amount: [''],
      CGST_amount: [''],
      SGST_amount: [''],
      Grand_Total: [''],
      Remark: [''],
      Sales_Order_Status: [''],
      itemsupdate: this.fb.array([
        this.createUpdatedProduct()
      ])
    })
   }

  ngOnInit(): void {
    this.BySalesorderId();
    this.loadHistory();
  }

  BySalesorderId() {
    this._activatedroute.params.subscribe(params => {
      const SalesOrder_id = params['SalesOrder_id'];
      this._rest.SalesOrderbyId(SalesOrder_id).subscribe((data: any) => {
        console.log(data);
        this.AllSalesorders = Array.isArray(data.data)
          ? data.data : [data.data];
      })
    })
  }

  History: any = [];
  HeaderHistory: any = [];
  ProductHistory: any = [];

  loadHistory() {

    this._activatedroute.params.subscribe(params => {

      const SalesOrder_id = params['SalesOrder_id'];

      this._rest.GetSalesorderHistory(SalesOrder_id).subscribe((res: any) => {

        this.History = res.data || res;
        // this.HeaderHistory = res.data || res;
        // this.ProductHistory = res.data || res;

        this.HeaderHistory = res.headerHistory;
        this.ProductHistory = res.productHistory;

        this.HeaderHistory = this.HeaderHistory.map((x: any) => ({

          ...x,

          old_salesorder: JSON.parse(x.old_salesorder),

          new_salesorder: JSON.parse(x.new_salesorder)

        }));

        this.ProductHistory = this.ProductHistory.map((x: any) => ({

          ...x,

          old_product: x.old_product ? JSON.parse(x.old_product) : null,

          new_product: x.new_product ? JSON.parse(x.new_product) : null

        }));

        console.log(this.History);
      });

    });
  }

  liked: boolean = false;
  Show() {
    this.liked = !this.liked;
  }
  selectedSalesorderId = 0;
  adminPassword = '';
  deletionReason = '';
  isDeleting: boolean = false;
  openDeleteModal(id: number) {
    this.selectedSalesorderId = id;
  }

  DeleteSalesorder() {
    if (!this.adminPassword || this.adminPassword.trim() === '') {
      alert('Please enter Admin Password');
      return;
    }
    if (!this.deletionReason || this.deletionReason.trim() === '') {
      alert('Please enter the reason for deletion');
      return;
    }
    if (this.deletionReason.trim().length < 5) {
      alert('Please enter a valid deletion reason');
      return;
    }
    if (!this.selectedSalesorderId) {
      alert('Invalid SalesOrder');
      return;
    }
    this.isDeleting = true;
    this._rest.DeleteSalesOrder(
      this.selectedSalesorderId,
      this.adminPassword,
      this.deletionReason.trim()
    )
      .subscribe({
        next: (res: any) => {
          this.isDeleting = false;
          alert(res.message);
          if (res.success) {
            this.BySalesorderId();
            this.adminPassword = '';
            this.deletionReason = '';
            this.selectedSalesorderId = 0;
            this.liked = false;
            const modalElement = document.getElementById('deleteVendorModal');
            if (modalElement) {
              const modal = (window as any).bootstrap.Modal.getInstance(modalElement);
              if (modal) {
                modal.hide();
              }
            }
          }
        },
        error: (err) => {
          this.isDeleting = false;
          console.log(err);
          if (err.error && err.error.message) {
            alert(err.error.message);
          } else {
            alert('Something went wrong while deleting Salesorder');
          }
        }
      });
  }

  printPdf(SalesOrder_id: any) {
    this._rest.GetSalesOrderPdf(SalesOrder_id).subscribe((file: Blob) => {
      const url = window.URL.createObjectURL(file);
      window.open(url, '_blank')
    });
  }


    addUpdatedProduct() {
      this.itemsupdate.push(
        this.createUpdatedProduct()
      );
    }
  
    createUpdatedProduct(): FormGroup {
      return this.fb.group({
        SalesOrderItem_id: [],
        Product_Name: ['', Validators.required],
        HSN_Code: [''],
        Ordered_Quantity: [1, Validators.required],
        Rate: [0, Validators.required],
        SubTotal: [{ value: 0, disabled: true }]
      });
    }
  
    calculateSubtotal(index: number) {
      const product = this.itemsupdate.at(index);
      const qty = Number(product.get('Ordered_Quantity')?.value) || 0;
      const rate = Number(product.get('Rate')?.value) || 0;
      const subtotal = qty * rate;
      product.get('SubTotal')?.setValue(subtotal);
    }
  
    get itemsupdate(): FormArray {
      return this.UpdateSalesOrderform.get('itemsupdate') as FormArray;
    }
  
    SelectedSaleorder: any = null;
  
    editRequirement(SalesOrder_id: any) {
      const data = this.AllSalesorders.find(
        r => Number(r.SalesOrder_id) === Number(SalesOrder_id)
      );
      if (!data) {
        console.error('Sales Order not found:', SalesOrder_id);
        return;
      }
      console.log('Selected Sales Order:', data);
      this.SelectedSaleorder = 1;
      this.UpdateSalesOrderform.patchValue({
        SalesOrder_id: data.SalesOrder_id,
        Customer_Name: data.Customer_Name,
        Company_Name: data.Company_Name,
        Company_Address: data.Company_Address,
        Delivery_Address: data.Delivery_Address,
        GST_No: data.GST_No,
        SubTotal: data.SubTotal || 0,
        // Total_Amount: data.Total_Amount || 0,
        Discount_Amount: data.Discount_Amount || 0,
        CGST_amount: data.CGST_amount || 0,
        SGST_amount: data.SGST_amount || 0,
        Grand_Total: data.Grand_Total || 0,
        Remark: data.Remark || '',
        Sales_Order_Status: data.Sales_Order_Status || ''
      });
  
      this.itemsupdate.clear();
  
      const products =
        data.itemsupdate ||
        data.items ||
        data.SalesOrderItems ||
        data.products ||
        [];
  
      console.log('Products to patch:', products);
  
      products.forEach((s: any) => {
        const qty = Number(s.Ordered_Quantity) || 0;
        const rate = Number(s.Rate) || 0;
        this.itemsupdate.push(
          this.fb.group({
            SalesOrderItem_id: [s.SalesOrderItem_id || null],
            Product_Name: [s.Product_Name || '', Validators.required],
            HSN_Code: [s.HSN_Code || ''],
            Ordered_Quantity: [qty, Validators.required],
            Rate: [rate, Validators.required],
            SubTotal: [{ value: qty * rate, disabled: true }]
          })
        );
      });
  
      console.log(
        'FormArray after patch:',
        this.itemsupdate.value
      );
    }
  
    removeUpdateProduct(index: number) {
      this.itemsupdate.removeAt(index);
    }
  
    Update() {
      if (this.UpdateSalesOrderform.invalid) {
        this.UpdateSalesOrderform.markAllAsTouched();
        return;
      }
      const SalesOrder_id = this.UpdateSalesOrderform.get('SalesOrder_id')?.value;
      const formData = this.UpdateSalesOrderform.getRawValue();
      console.log('Updating Sales Order:', formData);
      this._rest.UpdateaSaleOrder(
        SalesOrder_id,
        formData
      ).subscribe({
        next: (res: any) => {
          alert(res.message);
          if (res.success) {
            this.BySalesorderId();
            const modalElement =
              document.getElementById('exampleModal');
            if (modalElement) {
              const modal =
                bootstrap.Modal.getInstance(modalElement);
              if (modal) {
                modal.hide();
              }
            }
            console.log(
              'Sales Order Updated Successfully'
            );
          }
        },
        error: (error) => {
          console.error(
            'Update Sales Order failed:',
            error
          );
        }
      });
    }
}
