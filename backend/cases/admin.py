from django.contrib import admin

from .models import CaseDocument, RegisterNewCase

admin.site.register(RegisterNewCase)
admin.site.register(CaseDocument)
