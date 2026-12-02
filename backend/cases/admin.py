from django.contrib import admin

from .models import CaseDocument, RegisterNewCase

# Register your models here.

admin.site.register(RegisterNewCase)
admin.site.register(CaseDocument)
